import type { MetadataRoute } from 'next';
import { getCategories } from '@/lib/categories';
import { getPosts } from '@/lib/posts';
import { absoluteUrl } from '@/lib/site';

// Includes posts published from /admin; rebuilt at most once a minute.
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories] = await Promise.all([getPosts(), getCategories()]);
  const latest = posts.map((p) => p.date).sort().at(-1);
  return [
    { url: absoluteUrl('/'), lastModified: latest, changeFrequency: 'hourly', priority: 1 },
    ...categories.map(({ slug }) => ({ url: absoluteUrl(`/category/${slug}`), lastModified: latest, changeFrequency: 'daily' as const, priority: 0.7 })),
    ...posts.map((p) => ({ url: absoluteUrl(`/article/${p.slug}`), lastModified: p.updated, changeFrequency: 'weekly' as const, priority: 0.8 })),
    { url: absoluteUrl('/about'), changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/contact'), changeFrequency: 'yearly', priority: 0.3 },
    ...['/identity', '/privacy', '/terms'].map((path) => ({ url: absoluteUrl(path), changeFrequency: 'yearly' as const, priority: 0.2 })),
  ];
}
