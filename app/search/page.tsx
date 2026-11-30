import { SearchPosts } from "@/components/search";
import { categories, people, posts } from "@/lib/content";

export const metadata = { title: "Search" };
export default function SearchPage() {
  return <div className="reading-width"><div className="intro"><h1>Search</h1><p>Find a piece by its title, author, or subject.</p></div>
    <SearchPosts posts={posts} categories={categories} people={people} />
  </div>;
}
