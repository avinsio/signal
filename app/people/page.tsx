import { Directory } from "@/components/directory";
import { categories, people, posts, sources, sourceStatus } from "@/lib/content";

export const metadata = { title: "People" };
export default function People() {
  const directory = [...people].sort((a,b) => a.name.localeCompare(b.name)).map(person => ({
    ...person, count: posts.filter(post => post.authorId === person.id).length,
    links: sources.filter(source => source.authorId === person.id && sourceStatus[source.id]?.state === "ok")
      .map(source => ({ url: source.url, label: source.type === "archive" ? "Archive" : "Source feed" })),
  }));
  return <div className="reading-width">
    <div className="intro"><h1>People</h1><p>Explore the independent voices behind the collection.</p></div>
    <Directory people={directory} categories={categories} />
  </div>;
}
