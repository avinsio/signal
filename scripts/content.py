import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urljoin, urlsplit, urlunsplit

from bs4 import BeautifulSoup

from .editorial import categorize, rank

DATA = Path(__file__).resolve().parents[1] / "data"


def read(name):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def write(name, value):
    path = DATA / f"{name}.json"
    payload = json.dumps(value, ensure_ascii=False, indent=2) + "\n"
    if not path.exists() or path.read_text(encoding="utf-8") != payload:
        temporary = path.with_suffix(".tmp")
        temporary.write_text(payload, encoding="utf-8")
        temporary.replace(path)


def normalize(url, base=""):
    parts = urlsplit(urljoin(base, url))
    if parts.scheme not in {"http", "https"} or not parts.hostname or parts.username or parts.password:
        raise ValueError("Invalid HTTP URL")
    if parts.port not in {None, 80, 443}:
        raise ValueError("Unsupported port")
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True)
             if not k.lower().startswith("utm_") and k.lower() not in {"fbclid", "gclid", "mc_cid", "mc_eid"}]
    return urlunsplit((parts.scheme, parts.netloc.lower(), parts.path or "/", urlencode(sorted(query)), ""))


def clean(value, limit):
    soup = BeautifulSoup("<div>" + (value or "") + "</div>", "html.parser")
    for node in soup(["script", "style", "noscript"]):
        node.decompose()
    text = " ".join(soup.get_text(" ", strip=True).split())
    if len(text) <= limit:
        return text
    prefix = text[:limit - 1]
    return (prefix.rsplit(" ", 1)[0] if " " in prefix else prefix) + "…"


def build_post(source, item, now):
    title = clean(item["title"], 260)
    if len(title) < 5:
        raise ValueError("Missing title")
    url = normalize(item["url"], source["url"])
    excerpt = clean(item.get("excerpt"), 155) if source.get("allowExcerpt") else ""
    category, tags = categorize(title, excerpt, source["category"])
    inferred_type = next((kind for path, kind in source.get("typeByPath", {}).items()
                          if urlsplit(url).path.startswith(path)), None)
    default_type = {"youtube": "Video", "podcast": "Podcast"}.get(source["type"], "Article")
    post = {
        "id": hashlib.sha256(url.encode()).hexdigest()[:20],
        "title": title, "url": url, "authorId": source["authorId"], "author": source["author"],
        "sourceId": source["id"], "source": source.get("platform", "Personal site"),
        "type": item.get("type") or inferred_type or source.get("contentType") or default_type,
        "published": item.get("published"), "excerpt": excerpt, "category": category,
        "tags": tags, "fetchedAt": now.isoformat()
    }
    post["timelessScore"], score = rank(post, source["priority"], now)
    post["score"] = round(score, 2)
    return post


def merge(old, incoming, sources, now, limit=2000):
    by_url = {post["url"]: post for post in old}
    by_title = {(post["authorId"], post["title"].casefold()): post["url"] for post in old}
    for post in incoming:
        key = (post["authorId"], post["title"].casefold())
        previous = by_url.get(post["url"])
        if previous and previous.get("editorial"):
            continue
        if key in by_title and by_title[key] != post["url"]:
            continue
        if previous:
            post["fetchedAt"] = previous["fetchedAt"]
        by_url[post["url"]] = post
        by_title[key] = post["url"]

    posts = list(by_url.values())
    # Recency scores refresh with substantive collection changes, so quiet runs stay byte-stable.
    previous = {p["url"]: {k: v for k, v in p.items() if k not in {"score","timelessScore"}} for p in old}
    changed = len(posts) != len(old) or any(
        previous.get(p["url"]) != {k: v for k, v in p.items() if k not in {"score","timelessScore"}} for p in posts
    )
    if not changed and len(old) <= limit:
        return old
    for post in posts:
        post["timelessScore"], score = rank(post, sources.get(post["sourceId"], {}).get("priority", 4), now)
        post["score"] = round(score, 2)
    selected = sorted(posts, key=lambda p: (-p["score"], p["id"]))[:limit]
    if len(selected) == len(old) and all(
        previous.get(p["url"]) == {k: v for k, v in p.items() if k not in {"score", "timelessScore"}}
        for p in selected
    ):
        return old
    return selected


def feed_date(entry):
    date = entry.get("published_parsed") or entry.get("updated_parsed")
    if date:
        return datetime(*date[:6], tzinfo=UTC).date().isoformat()
    return None
