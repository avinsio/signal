import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PostList } from "@/components/feed";
import { categories, people, posts, sources, sourceStatus } from "@/lib/content";

type Params = { params: Promise<{id: string}> };
export const dynamicParams = false;
export function generateStaticParams() {
  return people.map(person => ({ id: person.id }));
}
export async function generateMetadata({ params }: Params) {
  const { id } = await params;
  return { title: people.find(person => person.id === id)?.name ?? "People" };
}
export default async function Profile({ params }: Params) {
  const { id } = await params;
  const person = people.find(item => item.id === id);
  if (!person) notFound();
  const collected = posts.filter(post => post.authorId === id);
  return <div className="reading-width">
    <div className="intro"><Link className="back-link" href="/people/"><ArrowLeft size={15} /> All people</Link>
      <h1>{person.name}</h1><p>{person.bio}</p>
      <div className="link-row"><a href={person.website}>Official website <ArrowUpRight size={14} /></a>
        {sources.filter(s => s.authorId === id && sourceStatus[s.id]?.state === "ok").map(source =>
          <a key={source.id} href={source.url}>{source.type === "archive" ? "Original archive" : "Verified feed"} <ArrowUpRight size={14} /></a>
        )}
      </div>
    </div>
    <div className="section-line"><h2>Collected work</h2><span className="muted">{collected.length} pieces</span></div>
    <PostList posts={collected} categories={categories} />
  </div>;
}
