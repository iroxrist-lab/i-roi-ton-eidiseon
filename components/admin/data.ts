import type { SupabaseClient } from '@supabase/supabase-js';

export type Category = { id: string; name: string; slug: string };
export type Status = 'draft' | 'published';

export type AdminArticle = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  category_id: string | null;
  status: Status;
  published_at: string | null;
  created_at: string;
  updated_at: string | null;
  /** Only present once supabase/admin-upgrade.sql has been run. */
  question?: string | null;
  statement?: string | null;
  categories: { name: string; slug: string } | null;
};

export const BUCKET = 'article-images';
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];

const BASE_COLUMNS = 'id,title,slug,excerpt,content,cover_image_url,category_id,status,published_at,created_at,updated_at,categories(name,slug)';

/** Postgres "undefined column": the optional question/statement columns haven't been added yet. */
const isMissingColumn = (e: { code?: string } | null) => e?.code === '42703';

/** Loads articles, with the question/statement columns when the database has them. */
export async function loadArticles(supabase: SupabaseClient, id?: string) {
  const run = (columns: string) => {
    const q = supabase.from('articles').select(columns).order('created_at', { ascending: false });
    return id ? q.eq('id', id) : q;
  };
  let res = await run(`${BASE_COLUMNS},question,statement`);
  let hasExtras = true;
  if (isMissingColumn(res.error)) {
    hasExtras = false;
    res = await run(BASE_COLUMNS);
  }
  return { rows: (res.data ?? []) as unknown as AdminArticle[], error: res.error, hasExtras };
}

/** The storage path of an image uploaded to our bucket, or null for outside URLs. */
export function storagePath(url: string | null) {
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  if (!url?.includes(marker)) return null;
  return decodeURIComponent(url.split(marker)[1].split('?')[0]);
}

/** Best effort: an old image that can't be deleted only costs storage space. */
export async function removeImage(supabase: SupabaseClient, url: string | null) {
  const path = storagePath(url);
  if (path) await supabase.storage.from(BUCKET).remove([path]);
}
