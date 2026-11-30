"use client";
import { useState, useSyncExternalStore } from "react";
import { ArrowDown, ChevronDown, Clock3 } from "lucide-react";
import { dailyReading, filterPosts, isRecent, sortPosts, utcDay, type Sort } from "@/lib/browse";
import type { Category, Post } from "@/lib/types";
import { PostItem } from "./post";

const placeholderDay = () => "";
const listenDay = (callback: () => void) => {
  const timer = window.setInterval(callback, 60_000);
  window.addEventListener("focus", callback);
  return () => { window.clearInterval(timer); window.removeEventListener("focus", callback); };
};
const PAGE = 12;

export function PostList({ posts, categories }: { posts: Post[]; categories: Category[] }) {
  const [limit, setLimit] = useState(PAGE);
  if (!posts.length) return <p className="empty">No articles match yet.</p>;
  return <div className="post-list">
    {posts.slice(0, limit).map(post => <PostItem key={post.id} post={post} categories={categories} />)}
    {posts.length > limit && <button className="outline-button load-more" onClick={() => setLimit(limit + PAGE)}>Load more <ArrowDown size={15} /></button>}
  </div>;
}

export function Feed({ posts, categories, updated }: { posts: Post[]; categories: Category[]; updated: string }) {
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<Sort>("recommended");
  const day = useSyncExternalStore(listenDay, utcDay, placeholderDay) || updated.slice(0, 10);
  const picks = day ? dailyReading(posts, day) : [];
  const results = sortPosts(filterPosts(posts, { category }), sort);
  return <>
    <div className="category-bar" role="group" aria-label="Filter by topic">
      {[{id: "", short: "All"}, ...categories].map(item => <button type="button" aria-pressed={category === item.id}
        key={item.id} onClick={() => setCategory(item.id)}>{item.short}</button>)}
    </div>
    <div className="feed-layout">
      <section aria-labelledby="feed-title">
        <div className="section-line">
          <h2 id="feed-title">{categories.find(item => item.id === category)?.name ?? "The Feed"}</h2>
          <label className="sort-control">
            <span className="sr-only">Sort feed</span>
            <select value={sort} onChange={event => setSort(event.target.value as Sort)}>
              <option value="recommended">Recommended</option><option value="latest">Latest</option><option value="timeless">Timeless</option>
            </select><ChevronDown size={13} aria-hidden="true" />
          </label>
        </div>
        <PostList key={category + sort} posts={results} categories={categories} />
      </section>
      <aside aria-labelledby="digest-title" className="digest">
        <h2 id="digest-title">Today’s Reading</h2>
        <p className="digest-intro">Five picks from across Signal.</p>
        {picks.length ? <ul>{picks.map(post => <li key={post.id}>
          <span className="digest-meta">{categories.find(item => item.id === post.category)?.short} <span>·</span> {isRecent(post.published, day) ? "New" : "From the archive"}</span>
          <a href={post.url} target="_blank" rel="noopener noreferrer">{post.title}</a>
          <span className="digest-author">{post.author}</span>
        </li>)}</ul> : <p className="empty">Reading picks appear when articles are available.</p>}
        {updated && <time className="updated" dateTime={updated}><Clock3 size={13} /> Collection updated {updated.slice(0, 10)}</time>}
      </aside>
    </div>
  </>;
}
