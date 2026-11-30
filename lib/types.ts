export type Post = {
  id: string;
  title: string;
  url: string;
  authorId: string;
  author: string;
  sourceId: string;
  source: string;
  type: string;
  published: string | null;
  excerpt: string;
  category: string;
  tags: string[];
  fetchedAt: string;
  score: number;
  timelessScore: number;
  editorial?: boolean;
};

export type Category = { id: string; name: string; short: string };
export type Person = { id: string; name: string; category: string; website: string; bio: string };
