import type { MetadataRoute } from 'next';
import { articles, categorySlugs } from '@/lib/articles';
import { absoluteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = articles.map((a) => a.date).sort().at(-1);
  return [
    { url: absoluteUrl('/'), lastModified: latest, changeFrequency: 'hourly', priority: 1 },
    ...categorySlugs.map((slug) => ({ url: absoluteUrl(`/category/${slug}`), lastModified: latest, changeFrequency: 'daily' as const, priority: 0.7 })),
    ...articles.map((a) => ({ url: absoluteUrl(`/article/${a.slug}`), lastModified: a.date, changeFrequency: 'weekly' as const, priority: 0.8 })),
    { url: absoluteUrl('/about'), changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/contact'), changeFrequency: 'yearly', priority: 0.3 },
  ];
}
