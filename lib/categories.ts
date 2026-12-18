// The site's sections, as managed from /admin/categories.
import { cache } from 'react';
import { getTranslations } from 'next-intl/server';
import { categorySlugs } from './articles';
import { builtInColors, defaultCategoryColor, isColor } from './category-style';
import { createSupabaseServerClient } from './supabase/server';

export type SiteCategory = { slug: string; name: string; color: string };

/** Postgres "undefined column": supabase/categories.sql hasn't been run yet. */
const isMissingColumn = (e: { code?: string } | null) => e?.code === '42703';

/** The built-in list, used until supabase/categories.sql is run or when the database can't be reached. */
async function builtIn(): Promise<SiteCategory[]> {
  const t = await getTranslations('categories');
  return categorySlugs.map((slug) => ({ slug, name: t(slug), color: builtInColors[slug] }));
}

/** The categories shown on the site, in menu order. Hidden ones are left out. */
export const getCategories = cache(async (): Promise<SiteCategory[]> => {
  const supabase = createSupabaseServerClient();
  if (!supabase) return builtIn();

  const { data, error } = await supabase.from('categories').select('slug,name,color').eq('hidden', false).order('position').order('name');
  if (error) {
    if (!isMissingColumn(error)) console.error('Supabase categories:', error.message);
    return builtIn();
  }
  return (data ?? []).map((c) => ({ slug: c.slug, name: c.name, color: isColor(c.color ?? '') ? c.color : defaultCategoryColor }));
});

export async function getCategory(slug: string) {
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}
