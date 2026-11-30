import { posts, sources, sourceStatus } from "@/lib/content";

export const metadata = { title: "About" };
export default function About() {
  const active = sources.filter(source => sourceStatus[source.id]?.state === "ok").length;
  return <div className="reading-width prose">
    <div className="intro"><h1>About Signal</h1><p>An independent reading feed built from original sources.</p></div>
    <h2>How sources are selected</h2>
    <p>Signal follows public feeds and archives from people who write about their work and ideas. Each item links to the original publication. The collection currently contains {posts.length} pieces, with {active} sources reporting a successful last check.</p>
    <h2>How the feed is ranked</h2>
    <p>Recommended uses topic matches, source priority, signs of educational or practical value, and a recency bonus. Timeless removes the recency bonus. Ranking scores are heuristic estimates of usefulness. Latest sorts by publication date, with undated pieces at the end.</p>
    <h2>Today’s Reading</h2>
    <p>The daily selection rotates among high-ranking pieces from several subjects. Pieces dated within the last seven days are marked New.</p>
    <h2>Bookmarks and updates</h2>
    <p>Bookmarks and the theme preference live in your browser. The collection is generated from public sources in a scheduled job. If a source fails, its previously published material stays available.</p>
  </div>;
}
