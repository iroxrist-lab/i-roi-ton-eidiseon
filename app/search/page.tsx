import { getPosts } from '@/lib/posts';
import { SearchClient } from '@/components/search-client';

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ q }, posts] = await Promise.all([searchParams, getPosts()]);
  const query = (Array.isArray(q) ? q[0] : q)?.slice(0, 100) ?? '';
  return <SearchClient key={query} posts={posts} initialQuery={query} />;
}
