import postsJson from "@/data/posts.json";
import categoriesJson from "@/data/categories.json";
import peopleJson from "@/data/people.json";
import sourcesJson from "@/data/sources.json";
import statusJson from "@/data/source-status.json";
import type { Post } from "./types";

export const posts: Post[] = postsJson;
export const categories = categoriesJson;
export const people = peopleJson;
export const sources = sourcesJson;
export const sourceStatus: Record<string, { state: string; items?: number }> = statusJson;
export const latestFetch = posts.reduce((latest, post) => post.fetchedAt > latest ? post.fetchedAt : latest, "");

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}
