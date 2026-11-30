import { Feed } from "@/components/feed";
import { categories, latestFetch, posts } from "@/lib/content";

export default function Home() {
  return <>
    <div className="intro">
      <h1>Good ideas, without the noise.</h1>
      <p>A curated collection of ideas from engineers, researchers, founders, and thinkers.</p>
    </div>
    <Feed posts={posts} categories={categories} updated={latestFetch} />
  </>;
}
