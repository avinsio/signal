"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { useBookmarks } from "./local";
import { SearchBox } from "./search";
import { PostList } from "./feed";
import { postIndex } from "@/lib/browse";
import type { Category } from "@/lib/types";

export function Saved({ categories }: { categories: Category[] }) {
  const [query, setQuery] = useState("");
  const saved = useBookmarks();
  const results = query.trim() ? postIndex(saved, categories).search(query.trim()).map(item => item.item) : saved;

  function exportBookmarks() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(saved, null, 2) + "\n"], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "signal-bookmarks.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <>
    <SearchBox value={query} onChange={setQuery} placeholder="Search saved articles" />
    <div className="section-line"><h2>Saved <span className="muted" role="status">({saved.length})</span></h2>
      <button className="outline-button" disabled={!saved.length} type="button" onClick={exportBookmarks}><Download size={15} /> Export JSON</button>
    </div>
    {saved.length ? <PostList key={query} posts={results} categories={categories} /> :
      <p className="empty">Use the bookmark icon on any article to save it for later.</p>}
  </>;
}
