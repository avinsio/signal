import { Saved } from "@/components/saved";
import { categories } from "@/lib/content";

export const metadata = { title: "Bookmarks" };
export default function Bookmarks() {
  return <div className="reading-width"><div className="intro"><h1>Bookmarks</h1>
    <p>Your reading list is stored locally in this browser.</p></div><Saved categories={categories} />
  </div>;
}
