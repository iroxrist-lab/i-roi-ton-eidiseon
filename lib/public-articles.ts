import { createSupabaseServerClient } from '@/lib/supabase/server';

export type PublicArticle = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  published_at: string | null;
  categories: { name: string; slug: string } | null;
  /** Present once supabase/admin-upgrade.sql has been run. */
  question?: string | null;
  statement?: string | null;
};

const COLUMNS = 'id,slug,title,excerpt,content,cover_image_url,published_at,categories(name,slug)';

/** Postgres "undefined column": the optional question/statement columns aren't there yet. */
const isMissingColumn = (e: { code?: string } | null) => e?.code === '42703';

export async function getPublishedArticles() {
  const supabase = createSupabaseServerClient();
  if (!supabase) return [];

  const run = (columns: string) => supabase.from('articles').select(columns).eq('status', 'published').order('published_at', { ascending: false });
  let { data, error } = await run(`${COLUMNS},question,statement`);
  if (isMissingColumn(error)) ({ data, error } = await run(COLUMNS));

  if (error) {
    console.error('Supabase articles:', error.message);
    return [];
  }

  return (data || []) as unknown as PublicArticle[];
}

export async function getPublishedArticleBySlug(slug: string) {
  const supabase = createSupabaseServerClient();
  if (!supabase) return null;

  const run = (columns: string) => supabase.from('articles').select(columns).eq('slug', slug).eq('status', 'published').maybeSingle();
  let { data, error } = await run(`${COLUMNS},question,statement`);
  if (isMissingColumn(error)) ({ data, error } = await run(COLUMNS));

  if (error) {
    console.error('Supabase article:', error.message);
    return null;
  }

  return data as unknown as PublicArticle | null;
}
