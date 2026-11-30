import math
import re
from datetime import date, datetime

from .content import normalize, read


def index(rows, key):
    result = {row[key]: row for row in rows}
    if len(result) != len(rows):
        raise ValueError(f"Duplicate {key}")
    return result


def validate(posts, people, sources, categories):
    people_ids = index(people, "id")
    sources_by_id = index(sources, "id")
    topics = index(categories, "id")
    index(posts, "id")
    index(posts, "url")
    if len(posts) > 2000:
        raise ValueError("Collection cap exceeded")
    for person in people:
        normalize(person["website"])
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", person["id"]) or person["category"] not in topics:
            raise ValueError("Invalid person")
    for source in sources:
        normalize(source["url"])
        if source["authorId"] not in people_ids or source["category"] not in topics or not 1 <= source["priority"] <= 5:
            raise ValueError("Invalid source")
    for post in posts:
        source = sources_by_id[post["sourceId"]]
        if source["authorId"] != post["authorId"] or people_ids[post["authorId"]]["name"] != post["author"]:
            raise ValueError("Author mismatch")
        if normalize(post["url"]) != post["url"] or post["category"] not in topics:
            raise ValueError("Invalid post URL or category")
        if not 5 <= len(post["title"]) <= 260 or len(post["excerpt"]) > 155:
            raise ValueError("Invalid title or excerpt")
        if not all(math.isfinite(post[k]) and post[k] >= 0 for k in ("score", "timelessScore")):
            raise ValueError("Invalid score")
        if post["published"] is not None:
            date.fromisoformat(post["published"])
        if datetime.fromisoformat(post["fetchedAt"]).tzinfo is None:
            raise ValueError("Fetch timestamp needs a timezone")


if __name__ == "__main__":
    validate(*(read(name) for name in ("posts", "people", "sources", "categories")))
    print("Collection validation passed")
