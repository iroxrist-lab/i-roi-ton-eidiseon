// Article text (title, summary, image alt) lives in messages/<locale>.json under `articles.<slug>`.
// Category names live under `categories.<slug>`.
import type messages from '@/messages/el.json';

export type ArticleSlug = keyof (typeof messages)['articles'];
export type LabelKey = keyof (typeof messages)['categories'];

export const categorySlugs = ['ellada', 'kosmos', 'politiki', 'oikonomia', 'koinonia', 'texnologia', 'athlitismos', 'politismos', 'lifestyle', 'astynomika', 'social-media'] as const;
export type CategorySlug = (typeof categorySlugs)[number];

export type Article = {
  id: string;
  slug: ArticleSlug;
  categorySlug: CategorySlug;
  /** Key under `categories` used for the label shown on cards (defaults to categorySlug). */
  labelKey: LabelKey;
  /** ISO date-time, formatted per locale at render time. */
  date: string;
  image: string;
};

export const articles: Article[] = [
  { id: '1', slug: 'to-topio-tis-enimerosis', categorySlug: 'koinonia', labelKey: 'analysis', date: '2026-12-14T07:30:00+02:00', image: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=1400&q=85' },
  { id: '2', slug: 'oikonomia-kai-kathimerinotita', categorySlug: 'oikonomia', labelKey: 'oikonomia', date: '2026-12-13T09:15:00+02:00', image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=900&q=80' },
  { id: '3', slug: 'technologia-kai-koinonia', categorySlug: 'texnologia', labelKey: 'texnologia', date: '2026-12-12T10:00:00+02:00', image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=900&q=80' },
  { id: '4', slug: 'diethneis-exelixeis', categorySlug: 'kosmos', labelKey: 'kosmos', date: '2026-12-11T08:45:00+02:00', image: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=900&q=80' },
  { id: '5', slug: 'ellada-topikes-proteraiotites', categorySlug: 'ellada', labelKey: 'ellada', date: '2026-12-10T11:20:00+02:00', image: 'https://images.unsplash.com/photo-1603565816030-6b389eeb23cb?w=900&q=80' },
  { id: '6', slug: 'politiki-dimosios-dialogos', categorySlug: 'politiki', labelKey: 'politiki', date: '2026-12-09T09:00:00+02:00', image: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?w=900&q=80' },
];

export const isCategory = (slug: string): slug is CategorySlug => (categorySlugs as readonly string[]).includes(slug);
export const getArticle = (slug: string) => articles.find((a) => a.slug === slug);
export const getRelated = (article: Article, count = 3) => articles.filter((a) => a.id !== article.id).slice(0, count);
