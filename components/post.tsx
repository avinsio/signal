import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Category, Post } from "@/lib/types";
import { BookmarkButton } from "./local";

function shortDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}

export function PostItem({ post, categories }: { post: Post; categories: Category[] }) {
  const category = categories.find(item => item.id === post.category);
  return <article className="post">
    <div className="post-meta">
      <Link href={`/people/${post.authorId}/`}>{post.author}</Link>
      {post.published && <><span aria-hidden="true">·</span><time dateTime={post.published}>{shortDate(post.published)}</time></>}
      <span aria-hidden="true">·</span><span>{post.source}</span>
    </div>
    <h3><a href={post.url} target="_blank" rel="noopener noreferrer">{post.title}<ArrowUpRight size={17} aria-hidden="true" /></a></h3>
    {post.excerpt && <p>{post.excerpt}</p>}
    <div className="post-bottom">
      <span className="post-topic">{category?.name ?? post.category}</span>
      {post.type !== "Article" && <span>{post.type}</span>}
    </div>
    <BookmarkButton post={post} />
  </article>;
}
