"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Radio, Search } from "lucide-react";
import { ThemeToggle } from "./local";

const routes = [["/", "Feed"], ["/people/", "People"], ["/bookmarks/", "Bookmarks"]];
export function Header() {
  const pathname = usePathname();
  return <header className="masthead">
    <div className="masthead-inner">
      <Link className="wordmark" href="/" aria-label="Signal home"><Radio size={23} strokeWidth={1.8} /> Signal<span>.</span></Link>
      <nav aria-label="Main">
        {routes.map(([url, label]) => {
          const active = url === "/" ? pathname === "/" : (pathname + "/").startsWith(url);
          return <Link href={url} aria-current={active ? "page" : undefined} key={url}>{label}</Link>;
        })}
      </nav>
      <div className="header-tools">
        <Link className="icon-button search-link" href="/search/" aria-label="Search"><Search size={17} /><span>Search</span></Link>
        <ThemeToggle />
      </div>
    </div>
  </header>;
}
