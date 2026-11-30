"use client";
import { useSyncExternalStore } from "react";
import { Bookmark, Moon, Sun } from "lucide-react";
import { bookmarkEvent, bookmarkKey, parseBookmarks, toggleBookmark } from "@/lib/bookmarks";
import type { Post } from "@/lib/types";

const themeKey = "signal:theme";
const themeEvent = "signal:theme";
function read(key: string, fallback: string) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

function write(key: string, value: string, event: string) {
  try {
    localStorage.setItem(key, value);
    window.dispatchEvent(new Event(event));
    return true;
  } catch {
    return false;
  }
}

function subscribe(event: string, callback: () => void) {
  window.addEventListener(event, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(event, callback);
    window.removeEventListener("storage", callback);
  };
}
const subscribeBookmarks = (callback: () => void) => subscribe(bookmarkEvent, callback);
const subscribeTheme = (callback: () => void) => subscribe(themeEvent, callback);

let cachedRaw = "";
let cachedBookmarks: Post[] = [];
function bookmarkSnapshot() {
  const raw = read(bookmarkKey, "[]");
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedBookmarks = parseBookmarks(raw);
  }
  return cachedBookmarks;
}
const emptyBookmarks: Post[] = [];
export function useBookmarks() {
  return useSyncExternalStore(subscribeBookmarks, bookmarkSnapshot, () => emptyBookmarks);
}

export function BookmarkButton({ post }: { post: Post }) {
  const saved = useBookmarks().some(item => item.id === post.id);
  const label = saved ? "Remove bookmark" : "Save bookmark";
  return <button type="button" className="icon-button save-button" title={label} aria-label={label + ": " + post.title}
    aria-pressed={saved} onClick={() => {
      const current = parseBookmarks(read(bookmarkKey, "[]"));
      if (!write(bookmarkKey, JSON.stringify(toggleBookmark(current, post)), bookmarkEvent)) {
        window.alert("This browser did not allow Signal to save your bookmarks.");
      }
    }}><Bookmark size={17} fill={saved ? "currentColor" : "none"} /></button>;
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribeTheme, () => document.documentElement.dataset.theme === "dark", () => false);
  return <button type="button" className="icon-button" title="Toggle theme" aria-label="Toggle dark theme"
    aria-pressed={dark} onClick={() => {
      const theme = dark ? "light" : "dark";
      document.documentElement.dataset.theme = theme;
      write(themeKey, theme, themeEvent);
      window.dispatchEvent(new Event(themeEvent));
    }}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>;
}
