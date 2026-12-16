import type { MetadataRoute } from 'next';
import { categorySlugs } from '@/lib/articles';
import { getPosts } from '@/lib/posts';
import { absoluteUrl } from '@/lib/site';

// Includes posts published from /admin, so build it per request.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts();
  const latest = posts.map((p) => p.date).sort().at(-1);
  return [
    { url: absoluteUrl('/'), lastModified: latest, changeFrequency: 'hourly', priority: 1 },
    ...categorySlugs.map((slug) => ({ url: absoluteUrl(`/category/${slug}`), lastModified: latest, changeFrequency: 'daily' as const, priority: 0.7 })),
    ...posts.map((p) => ({ url: absoluteUrl(`/article/${p.slug}`), lastModified: p.date, changeFrequency: 'weekly' as const, priority: 0.8 })),
    { url: absoluteUrl('/about'), changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/contact'), changeFrequency: 'yearly', priority: 0.3 },
    ...['/identity', '/privacy', '/terms'].map((path) => ({ url: absoluteUrl(path), changeFrequency: 'yearly' as const, priority: 0.2 })),
  ];
}
