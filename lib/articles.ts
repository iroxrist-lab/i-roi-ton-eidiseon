// The original sections, used only until supabase/categories.sql is run (see lib/categories.ts).
// Their names live in messages/<locale>.json under `categories.<slug>`.
export const categorySlugs = ['ellada', 'kosmos', 'politiki', 'oikonomia', 'koinonia', 'texnologia', 'athlitismos', 'politismos', 'lifestyle', 'astynomika', 'social-media'] as const;
export type CategorySlug = (typeof categorySlugs)[number];
