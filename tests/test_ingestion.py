import unittest
from datetime import UTC, datetime
from unittest.mock import Mock

from scripts.content import build_post, merge, normalize
from scripts.editorial import categorize, rank
from scripts.fetch_content import collect, parse_feed
from scripts.validate_data import validate

NOW = datetime(2026, 11, 30, tzinfo=UTC)
SOURCE = {"id": "ada", "authorId": "ada", "author": "Ada", "url": "https://example.com/feed",
          "category": "engineering", "priority": 4, "type": "rss"}
PERSON = {"id": "ada", "name": "Ada", "category": "engineering", "website": "https://example.com"}
RSS = b"""<rss version="2.0"><channel><title>Test</title><item><title>Database design</title>
<link>https://example.com/database</link><pubDate>Mon, 30 Nov 2026 01:00:00 GMT</pubDate>
<description>Useful database notes</description></item></channel></rss>"""
ATOM = b"""<feed xmlns="http://www.w3.org/2005/Atom"><title>Test</title><entry>
<title>Database design</title><link href="https://example.com/database"/>
<published>2026-11-30T01:00:00Z</published><author><name>Ada</name></author>
</entry></feed>"""


class IngestionTests(unittest.TestCase):
    def test_rss_and_atom(self):
        reader = Mock()
        for xml in (RSS, ATOM):
            reader.fetch.return_value = (xml, {"ETag": "abc"}, SOURCE["url"])
            posts, status = collect(reader, SOURCE, {"etag": "old"}, NOW)
            self.assertEqual(posts[0]["published"], "2026-11-30")
            self.assertEqual(status["etag"], "abc")
            reader.fetch.assert_called_with(SOURCE["url"], {"If-None-Match": "old"}, 4_000_000)

    def test_reject_untrusted_author_on_shared_feed(self):
        self.assertEqual(list(parse_feed(ATOM, {**SOURCE, "requireAuthor": "Other"})), [])
        self.assertEqual(len(list(parse_feed(ATOM, {**SOURCE, "requireAuthor": "Ada"}))), 1)

    def test_url_normalization(self):
        self.assertEqual(normalize("/foo?utm_medium=rss&id=1#note", "https://EXAMPLE.COM/feed"),
                         "https://example.com/foo?id=1")
        with self.assertRaises(ValueError):
            normalize("javascript:alert(1)")

    def test_duplicate_and_stable_fetch_timestamp(self):
        base = build_post(SOURCE, {"url": "/first", "title": "Database design"}, NOW)
        copy = build_post(SOURCE, {"url": "/mirror", "title": "DATABASE DESIGN"}, NOW)
        later = {**base, "fetchedAt": "2026-12-01T00:00:00+00:00"}
        result = merge([base], [copy, later], {"ada": SOURCE}, NOW)
        self.assertEqual(result, [base])

    def test_categories_and_ranking(self):
        self.assertEqual(categorize("Building a language model", "", "engineering")[0], "ai")
        good = build_post(SOURCE, {"url": "/guide", "title": "A guide to database design", "published": "2026-11-30"}, NOW)
        spam = {**good, "title": "Sponsored database discount"}
        self.assertGreater(rank(good, 4, NOW)[1], rank(spam, 4, NOW)[1])

    def test_failure_and_not_modified(self):
        reader = Mock()
        reader.fetch.return_value = (b"<html>Unavailable</html>", {}, SOURCE["url"])
        with self.assertRaises(ValueError):
            collect(reader, SOURCE, {}, NOW)
        reader.fetch.return_value = (None, {}, SOURCE["url"])
        self.assertEqual(collect(reader, SOURCE, {"etag": "unchanged"}, NOW), ([], {"etag": "unchanged", "state": "ok"}))
        previous = build_post(SOURCE, {"url": "/guide", "title": "Database design"}, NOW)
        self.assertEqual(merge([previous], [], {"ada": SOURCE}, NOW), [previous])

    def test_validation(self):
        post = build_post(SOURCE, {"url": "/guide", "title": "Database design"}, NOW)
        categories = [{"id": "engineering"}]
        validate([post], [PERSON], [SOURCE], categories)
        with self.assertRaises(ValueError):
            validate([post, post], [PERSON], [SOURCE], categories)
        with self.assertRaises(ValueError):
            validate([{**post, "author": "other"}], [PERSON], [SOURCE], categories)
