import { getCategories } from '@/lib/categories';
import { getPosts } from '@/lib/posts';
import { SearchClient } from '@/components/search-client';

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ q }, posts, categories] = await Promise.all([searchParams, getPosts(), getCategories()]);
  const query = (Array.isArray(q) ? q[0] : q)?.slice(0, 100) ?? '';
  return <SearchClient key={query} posts={posts} categories={categories} initialQuery={query} />;
}
