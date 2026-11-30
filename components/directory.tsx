"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SearchBox } from "./search";
import type { Category, Person } from "@/lib/types";

type Entry = Person & { count: number; links: { url: string; label: string }[] };

export function Directory({ people, categories }: { people: Entry[]; categories: Category[] }) {
  const [query, setQuery] = useState("");
  const results = people.filter(person => {
    const topic = categories.find(c => c.id === person.category);
    return (person.name + " " + person.bio + " " + (topic?.name ?? "")).toLowerCase().includes(query.trim().toLowerCase());
  });
  return <>
    <SearchBox value={query} onChange={setQuery} placeholder="Find a person or topic" />
    <div className="section-line"><h2>Directory</h2><span className="muted" role="status">{results.length} people</span></div>
    {results.length ? results.map(person => <article className="person-row" key={person.id}>
      <div className="muted">{categories.find(c => c.id === person.category)?.name} · {person.count} {person.count === 1 ? "piece" : "pieces"}</div>
      <h3><Link href={`/people/${person.id}/`}>{person.name}<ArrowRight size={16} /></Link></h3>
      <p>{person.bio}</p>
      <div className="link-row"><a href={person.website}>Website <ArrowUpRight size={13} /></a>
        {person.links.map(link => <a href={link.url} key={link.url}>{link.label} <ArrowUpRight size={13} /></a>)}</div>
    </article>) : <p className="empty">No people match your search.</p>}
  </>;
}
