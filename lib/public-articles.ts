import { createSupabaseServerClient } from '@/lib/supabase/server';

export type PublicArticle = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  published_at: string | null;
  updated_at: string | null;
  categories: { name: string; slug: string } | null;
  /** Present once supabase/admin-upgrade.sql has been run. */
  question?: string | null;
  statement?: string | null;
  /** Byline; present once supabase/writers.sql has been run. */
  author_name?: string | null;
  /** Search and sharing fields; present once supabase/seo.sql has been run. */
  meta_description?: string | null;
  cover_alt?: string | null;
  cover_caption?: string | null;
};

const COLUMNS = 'id,slug,title,excerpt,content,cover_image_url,published_at,updated_at,categories(name,slug)';

/** Postgres "undefined column": an optional column isn't there yet. */
const isMissingColumn = (e: { code?: string } | null) => e?.code === '42703';

/**
 * Column lists to try in turn, newest first: SEO fields (seo.sql), author_name (writers.sql),
 * question/statement (admin-upgrade.sql). An older database just gets fewer fields.
 */
const COLUMN_SETS = [
  `${COLUMNS},question,statement,author_name,meta_description,cover_alt,cover_caption`,
  `${COLUMNS},question,statement,author_name`,
  `${COLUMNS},question,statement`,
  COLUMNS,
];

export async function getPublishedArticles() {
  const supabase = createSupabaseServerClient();
  if (!supabase) return [];

  const run = (columns: string) => supabase.from('articles').select(columns).eq('status', 'published').order('published_at', { ascending: false });
  let { data, error } = await run(COLUMN_SETS[0]);
  for (const columns of COLUMN_SETS.slice(1)) if (isMissingColumn(error)) ({ data, error } = await run(columns));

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
  let { data, error } = await run(COLUMN_SETS[0]);
  for (const columns of COLUMN_SETS.slice(1)) if (isMissingColumn(error)) ({ data, error } = await run(columns));

  if (error) {
    console.error('Supabase article:', error.message);
    return null;
  }

  return data as unknown as PublicArticle | null;
}

/** Number of shared comments per post (from supabase/comments.sql); empty until that has been run. */
export async function getCommentCounts(slugs: string[]) {
  const counts = new Map<string, number>();
  const supabase = createSupabaseServerClient();
  if (!supabase || slugs.length === 0) return counts;
  const { data, error } = await supabase.rpc('get_comment_counts', { p_slugs: slugs });
  if (error) {
    if (error.code !== 'PGRST202') console.error('Supabase comment counts:', error.message);
    return counts;
  }
  for (const row of (data ?? []) as { article_slug: string; total: number }[]) counts.set(row.article_slug, Number(row.total));
  return counts;
}
