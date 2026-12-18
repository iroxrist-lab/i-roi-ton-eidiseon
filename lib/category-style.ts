import type { CategorySlug } from './articles';

/** One family of muted tones that sit well next to navy and red. The admin picks from these. */
export const categoryPalette = [
  '#2f6db5',
  '#4b8fd6',
  '#2fa3c7',
  '#2b8a8a',
  '#3f9a5c',
  '#c58a1e',
  '#e0185f',
  '#b8507e',
  '#d9739b',
  '#7a5ba8',
  '#3d4a63',
  '#6b7280',
] as const;

/** The site's accent red: the dot for an article with no (visible) category. */
export const defaultCategoryColor = '#e0185f';

/** Colours used before categories were kept in the database (supabase/categories.sql). */
export const builtInColors: Record<CategorySlug, string> = {
  ellada: '#2f6db5',
  kosmos: '#2b8a8a',
  politiki: '#e0185f',
  oikonomia: '#c58a1e',
  koinonia: '#7a5ba8',
  texnologia: '#4b8fd6',
  athlitismos: '#3f9a5c',
  politismos: '#b8507e',
  lifestyle: '#d9739b',
  astynomika: '#3d4a63',
  'social-media': '#2fa3c7',
};

export const isColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);
