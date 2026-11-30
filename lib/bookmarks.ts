import type { Post } from "./types.ts";

export const bookmarkKey = "signal:bookmarks:v1";
export const bookmarkEvent = "signal:bookmarks";

export function parseBookmarks(raw: string | null): Post[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((post): post is Post => Boolean(
      post && typeof post.id === "string" && typeof post.title === "string" &&
      typeof post.url === "string" && /^https?:\/\//i.test(post.url) &&
      typeof post.author === "string" && typeof post.authorId === "string" &&
      typeof post.excerpt === "string" && typeof post.category === "string" && Array.isArray(post.tags) &&
      (post.published === null || (typeof post.published === "string" && Number.isFinite(Date.parse(post.published))))
    ));
  } catch {
    return [];
  }
}

export function toggleBookmark(saved: Post[], post: Post): Post[] {
  return saved.some(item => item.id === post.id)
    ? saved.filter(item => item.id !== post.id) : [post, ...saved];
}
