"""Fetch public sources and preserve the last usable collection on source failure."""
import argparse
import logging
import hashlib
import json
import re
import time
from datetime import UTC, datetime
from urllib import robotparser
from urllib.parse import urlsplit

import feedparser
import requests
from bs4 import BeautifulSoup
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from .content import build_post, clean, feed_date, merge, normalize, read, write
from .validate_data import validate

AGENT = "SignalReader"
MAX_BYTES = 4_000_000
LOG = logging.getLogger("signal")


class Reader:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers["User-Agent"] = AGENT
        retries = Retry(total=2, backoff_factor=0.5, status_forcelist=[408, 500, 502, 503, 504],
                        raise_on_status=False, respect_retry_after_header=False)
        self.session.mount("https://", HTTPAdapter(max_retries=retries))
        self.session.mount("http://", HTTPAdapter(max_retries=retries))
        self.robots = {}
        self.last_request = {}

    def request(self, url, headers=None):
        host = urlsplit(url).netloc
        time.sleep(max(0, 1 - (time.monotonic() - self.last_request.get(host, 0))))
        self.last_request[host] = time.monotonic()
        return self.session.get(url, headers=headers, timeout=(5, 12), allow_redirects=False, stream=True)

    def robots_response(self, url):
        for _ in range(5):
            response = self.request(url)
            if not response.is_redirect:
                return response
            try:
                url = normalize(response.headers["Location"], url)
            finally:
                response.close()
        raise ValueError("Too many robots.txt redirects")

    def permitted(self, url):
        parts = urlsplit(url)
        origin = f"{parts.scheme}://{parts.netloc}"
        if origin not in self.robots:
            with self.robots_response(origin + "/robots.txt") as response:
                if response.status_code in {404, 410}:
                    self.robots[origin] = None
                elif response.status_code == 200:
                    rules = robotparser.RobotFileParser()
                    rules.parse(response.raw.read(300_000, decode_content=True).decode("utf-8", "replace").splitlines())
                    self.robots[origin] = rules
                else:
                    # An unavailable or redirected policy is treated conservatively.
                    raise ValueError(f"robots.txt HTTP {response.status_code}")
        rules = self.robots[origin]
        if rules is not None and not rules.can_fetch(AGENT, url):
            raise ValueError("Blocked by robots.txt")
        delay = rules.crawl_delay(AGENT) or rules.crawl_delay("*") if rules else None
        if delay:
            time.sleep(max(0, delay - (time.monotonic() - self.last_request.get(parts.netloc, 0))))

    def fetch(self, url, headers=None, max_bytes=MAX_BYTES):
        for _ in range(5):
            self.permitted(url)
            with self.request(url, headers) as response:
                if response.is_redirect:
                    url = normalize(response.headers["Location"], url)
                    headers = None
                    continue
                if response.status_code == 304:
                    return None, response.headers, url
                response.raise_for_status()
                body = bytearray()
                for chunk in response.iter_content(65536):
                    body.extend(chunk)
                    if len(body) > max_bytes:
                        raise ValueError("Response exceeded size limit")
                return bytes(body), response.headers, url
        raise ValueError("Too many redirects")


def parse_feed(body, source):
    parsed = feedparser.parse(body)
    if not parsed.version or not parsed.entries:
        raise ValueError("No readable RSS or Atom entries")
    for entry in parsed.entries[:80]:
        required = source.get("requireAuthor", "").casefold()
        authors = [a.get("name", "").casefold() for a in entry.get("authors", [])]
        authors.append(entry.get("author", "").casefold())
        if required and not any(name == required or required in name.split(", ") for name in authors):
            continue
        prefix = source.get("pathPrefixes")
        if prefix and not urlsplit(entry.get("link", "")).path.startswith(tuple(prefix)):
            continue
        if entry.get("title") and entry.get("link"):
            yield dict(title=entry.title, url=entry.link, published=feed_date(entry), excerpt=entry.get("summary", ""))


def collect(reader, source, cache, now):
    validators = {key: cache[field] for key, field in (
        ("If-None-Match", "etag"), ("If-Modified-Since", "modified")
    ) if cache.get(field)}
    body, headers, final_url = reader.fetch(source["url"], validators, source.get("maxBytes", MAX_BYTES))
    if body is None:
        return [], {**cache, "state": "ok"}
    if source["type"] == "archive":
        soup = BeautifulSoup(body, "html.parser")
        items = []
        for anchor in soup.select(source["selector"]):
            href = anchor.get("href", "")
            title = anchor.get_text(" ", strip=True)
            if source.get("chapterTemplate"):
                match = re.fullmatch(r"javascript:Goto\(1,(\d{1,2})\)", href)
                if not match:
                    continue
                href = source["chapterTemplate"].format(chapter=int(match[1]))
                title = re.sub(r"^Chapter \d+\.\s*", "", title)
            try:
                url = normalize(href, final_url)
            except ValueError:
                continue
            if urlsplit(url).hostname == urlsplit(final_url).hostname and url != final_url:
                items.append(dict(title=title, url=url, type=source.get("contentType", "Essay")))
            if len(items) >= 60:
                break
        if not items:
            raise ValueError("Archive selector returned no links")
    elif source["type"] == "hackernews":
        items = []
        ids = json.loads(body)
        if not isinstance(ids, list):
            raise ValueError("Expected an HN submitted-items list")
        for item_id in ids[:15]:
            if not isinstance(item_id, int):
                continue
            raw, _, _ = reader.fetch(f"https://hacker-news.firebaseio.com/v0/item/{item_id}.json")
            entry = json.loads(raw) or {}
            if entry.get("type") == "story" and entry.get("by") == source["username"] and entry.get("title"):
                items.append(dict(title=entry["title"], url=f"https://news.ycombinator.com/item?id={item_id}",
                                  published=datetime.fromtimestamp(entry["time"], UTC).date().isoformat(), type="Discussion"))
        # An unchanged submitted list can still contain edited links.
        headers = {}
    else:
        items = parse_feed(body, source)
    posts = []
    for item in items:
        try:
            posts.append(build_post({**source, "url": final_url}, item, now))
        except (ValueError, TypeError, KeyError) as exc:
            LOG.warning("%s: skipping invalid item (%s)", source["id"], exc)
    if not posts:
        raise ValueError("No eligible entries found")
    return posts, dict(state="ok", items=len(posts), etag=headers.get("ETag"), modified=headers.get("Last-Modified"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", action="append", help="Only fetch this source ID (repeatable)")
    parser.add_argument("--limit", type=int, default=2000)
    parser.add_argument("--cold", action="store_true", help="Ignore cached HTTP validators")
    args = parser.parse_args()
    if not 1 <= args.limit <= 2000:
        parser.error("--limit must be 1–2000")
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    sources = read("sources")
    known = {s["id"]: s for s in sources}
    if args.source and set(args.source) - known.keys():
        parser.error("Unknown source ID")
    now = datetime.now(UTC).replace(microsecond=0)
    old = read("posts")
    status = read("source-status")
    people = {s["authorId"]: dict(id=s["authorId"], name=s["author"], bio=s["bio"],
                               category=s["category"], website=s["website"]) for s in sources}
    reader = Reader()
    incoming = []
    for source in sources:
        sid = source["id"]
        if args.source and sid not in args.source:
            continue
        if not source["enabled"]:
            status[sid] = {"state": "disabled"}
            continue
        cache = status.get(sid, {})
        fingerprint = hashlib.sha256(json.dumps(source, sort_keys=True).encode()).hexdigest()[:16]
        if cache.get("config") != fingerprint:
            cache = {}
        try:
            posts, result = collect(reader, source, {} if args.cold else cache, now)
            result.pop("error", None)
            result["config"] = fingerprint
            status[sid] = result
            incoming.extend(posts)
            LOG.info("%s: %d eligible entries", sid, len(posts))
        except (ValueError, KeyError, TypeError, requests.RequestException) as exc:
            # Keep HTTP validators so a recovered server can still return 304.
            status[sid] = {**cache, "state": "error", "config": fingerprint, "error": clean(str(exc), 180)}
            LOG.warning("%s: %s", sid, exc)
    posts = merge(old, incoming, known, now, args.limit)
    people = list(people.values())
    validate(posts, people, sources, read("categories"))
    write("people", people)
    write("posts", posts)
    write("source-status", status)
    LOG.info("%d posts in collection", len(posts))


if __name__ == "__main__":
    main()
