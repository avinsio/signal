"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { filterPosts, postIndex, type Filters } from "@/lib/browse";
import type { Category, Person, Post } from "@/lib/types";
import { PostList } from "./feed";

export function SearchBox({ value, onChange, placeholder = "Search titles, people, and ideas" }: {
  value: string; onChange: (value: string) => void; placeholder?: string;
}) {
  return <label className="search-field">
    <Search size={19} aria-hidden="true" /><span className="sr-only">{placeholder}</span>
    <input type="search" placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} />
  </label>;
}

export function SearchPosts({ posts, categories, people }: { posts: Post[]; categories: Category[]; people: Person[] }) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>({});
  const index = useMemo(() => postIndex(posts, categories), [posts, categories]);
  const matched = query.trim() ? index.search(query.trim()).map(item => item.item) : posts;
  const results = filterPosts(matched, filters);
  const types = [...new Set(posts.map(post => post.type))].sort();
  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters(current => ({ ...current, [key]: value }));
  }
  return <>
    <SearchBox value={query} onChange={setQuery} />
    <div className="filters">
      <label>Topic<select value={filters.category ?? ""} onChange={e => update("category", e.target.value)}>
        <option value="">All topics</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select></label>
      <label>Author<select value={filters.author ?? ""} onChange={e => update("author", e.target.value)}>
        <option value="">All authors</option>{[...people].sort((a,b) => a.name.localeCompare(b.name)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select></label>
      <label>Type<select value={filters.type ?? ""} onChange={e => update("type", e.target.value)}>
        <option value="">All types</option>{types.map(t => <option key={t}>{t}</option>)}
      </select></label>
      <label>Published since<input type="date" value={filters.from ?? ""} onChange={e => update("from", e.target.value)} /></label>
    </div>
    <div className="section-line"><h2>Results</h2><span className="muted" role="status">{results.length} found</span></div>
    <PostList key={JSON.stringify([query,filters])} posts={results} categories={categories} />
  </>;
}
