import { getPosts } from '@/lib/posts';
import { SearchClient } from '@/components/search-client';

export default async function SearchPage() {
  return <SearchClient posts={await getPosts()} />;
}
