// The site's sections. Category names live in messages/<locale>.json under `categories.<slug>`.
import type messages from '@/messages/el.json';

export type LabelKey = keyof (typeof messages)['categories'];

export const categorySlugs = ['ellada', 'kosmos', 'politiki', 'oikonomia', 'koinonia', 'texnologia', 'athlitismos', 'politismos', 'lifestyle', 'astynomika', 'social-media'] as const;
export type CategorySlug = (typeof categorySlugs)[number];

export const isCategory = (slug: string): slug is CategorySlug => (categorySlugs as readonly string[]).includes(slug);
