import Fuse from "fuse.js";
import type { Category, Post } from "./types.ts";

export type Filters = { category?: string; author?: string; type?: string; from?: string };
export type Sort = "recommended" | "latest" | "timeless";

export function postIndex(posts: Post[], categories: Category[] = []) {
  const labels = new Map(categories.map(category => [category.id, category.name + " " + category.short]));
  return new Fuse(posts.map(post => ({ ...post, topic: labels.get(post.category) ?? post.category })), { threshold: 0.36, ignoreLocation: true, keys: [
    {name: "title", weight: 4}, {name: "author", weight: 2}, "topic", "category", "tags", "excerpt",
  ] });
}

export function filterPosts(posts: Post[], filters: Filters) {
  return posts.filter(post =>
    (!filters.category || post.category === filters.category) &&
    (!filters.author || post.authorId === filters.author) &&
    (!filters.type || post.type === filters.type) &&
    (!filters.from || (post.published ?? "") >= filters.from)
  );
}

export function sortPosts(posts: Post[], sort: Sort) {
  return [...posts].sort((a,b) => {
    const byDate = (b.published ?? "").localeCompare(a.published ?? "");
    if (sort === "latest") return byDate || b.score - a.score;
    if (sort === "timeless") return b.timelessScore - a.timelessScore || a.title.localeCompare(b.title);
    return b.score - a.score || byDate;
  });
}

const readingTopics = [
  ["engineering", "ai"], ["career", "learning"], ["life", "decision"],
  ["business", "economics"], ["science"],
];
export const utcDay = () => new Date().toISOString().slice(0, 10);

export function dailyReading(posts: Post[], day: string) {
  const pool = sortPosts(posts, "recommended");
  const epochDay = Math.floor(Date.parse(day) / 86_400_000);
  const selected: Post[] = [];
  for (const group of readingTopics) {
    const eligible = pool.filter(post => group.includes(post.category)).slice(0, 12);
    if (eligible.length) selected.push(eligible[epochDay % eligible.length]);
  }
  for (const post of pool) {
    if (selected.length >= 5) break;
    if (!selected.some(item => item.id === post.id)) selected.push(post);
  }
  return selected;
}

export function isRecent(published: string | null, day: string) {
  if (!published) return false;
  const age = Date.parse(day) - Date.parse(published);
  return age >= 0 && age < 7 * 86_400_000;
}
