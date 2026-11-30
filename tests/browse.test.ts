import assert from "node:assert/strict";
import { test } from "node:test";
import { dailyReading, filterPosts, postIndex, sortPosts } from "../lib/browse.ts";
import { parseBookmarks, toggleBookmark } from "../lib/bookmarks.ts";
import type { Post } from "../lib/types.ts";

const article: Post = {
  id: "a", title: "Database design", url: "https://example.com/a", authorId: "ada", author: "Ada",
  sourceId: "ada", source: "Blog", type: "Article", published: "2026-11-30", excerpt: "Database indexes and queries",
  category: "engineering", tags: ["database"], fetchedAt: "2026-11-30T00:00:00Z", score: 45, timelessScore: 31,
};
const second: Post = {...article, id: "b", url: "https://example.com/b", title: "Practical SQL", score: 35, category: "engineering", published: "2026-01-01"};

test("search matches a misspelling, author, and excerpt terms", () => {
  const index = postIndex([article]);
  for (const q of ["databse", "Ada", "queries"]) assert.equal(index.search(q)[0]?.item.id, "a");
});

test("filters combine with date and sorting", () => {
  assert.deepEqual(filterPosts([article, second], {author:"ada", type:"Article", from:"2026-11-01"}), [article]);
  assert.deepEqual(sortPosts([second, article], "latest"), [article, second]);
});

test("daily reading rotates its first pick with a unique fallback", () => {
  const first = dailyReading([article, second], "2026-11-30");
  assert.equal(new Set(first.map(item => item.id)).size, 2);
  assert.notEqual(first[0].id, dailyReading([article, second], "2026-12-01")[0].id);
});

test("bookmark payload round trips and toggles removal", () => {
  const saved = toggleBookmark([], article);
  assert.deepEqual(parseBookmarks(JSON.stringify(saved)), [article]);
  assert.deepEqual(toggleBookmark(saved, article), []);
  assert.deepEqual(parseBookmarks("damaged"), []);
});
