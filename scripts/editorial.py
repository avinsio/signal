"""Configurable topic matching and ranking."""
import re
from datetime import UTC, datetime

TOPICS = {
    "ai": ("machine learning", "language model", "llm", "neural network", "deep learning", "artificial intelligence"),
    "engineering": ("software architecture", "refactoring", "database", "programming", "distributed systems"),
    "career": ("career", "job search", "interview", "mentorship"),
    "life": ("happiness", "relationships", "meaning", "philosophy"),
    "business": ("startup", "entrepreneur", "founder", "marketing", "customers"),
    "science": ("physics", "quantum", "scientific method", "astronomy"),
    "learning": ("habits", "focus", "learning", "study", "productivity"),
    "decision": ("decision making", "mental model", "uncertainty", "cognitive bias"),
    "economics": ("economics", "interest rates", "inflation", "investing", "industrial policy"),
}
PROMOTIONAL = re.compile(r"\b(sponsored|discount|coupon|sale ends|buy now|webinar registration|announcing|class launches|course now available|public launch|roundup|assorted links)\b", re.I)
EDUCATIONAL = re.compile(r"\b(how to|guide|tutorial|explained|lessons?|design|analysis|principles|patterns|case study)\b", re.I)
CLICKBAIT = re.compile(r"\b(you won't believe|one weird trick|shocking secret)\b", re.I)


def categorize(title, excerpt, fallback):
    matches = {}
    for category, terms in TOPICS.items():
        found = [term for term in terms if re.search(rf"\b{re.escape(term)}\b", title + " " + excerpt, re.I)]
        if found:
            matches[category] = (sum(3 if term in title.lower() else 1 for term in found), found)
    if not matches:
        return fallback, []
    winner = max(matches, key=lambda key: (matches[key][0], key == fallback))
    return winner, matches[winner][1]


def rank(post, priority, now=None):
    now = now or datetime.now(UTC)
    text = post["title"] + " " + post["excerpt"]
    timeless = 28 + priority * 4 + min(len(post["tags"]), 4) * 3
    timeless += 15 if EDUCATIONAL.search(text) else 0
    timeless += 7 if post.get("editorial") else 0
    timeless -= 30 if PROMOTIONAL.search(text) or CLICKBAIT.search(text) else 0
    timeless -= 8 if len(post["excerpt"]) < 65 else 0
    days = (now.date() - datetime.fromisoformat(post["published"]).date()).days if post["published"] else 3650
    return max(0, timeless), max(0, timeless + 15 - max(0, days) / 10)
