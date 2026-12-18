import type { SupabaseClient } from '@supabase/supabase-js';

export type Category = { id: string; name: string; slug: string; hidden?: boolean };
/** A category as the Categories page manages it; needs supabase/categories.sql. */
export type ManagedCategory = Category & { color: string; position: number; hidden: boolean };

/**
 * Asks the site to rebuild its cached pages now (app/api/revalidate), after an admin's change that
 * readers see. Returns false if that failed; the pages then catch up on their own within a minute or two.
 */
export async function refreshSite(supabase: SupabaseClient) {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return false;
    const res = await fetch('/api/revalidate', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    return res.ok;
  } catch {
    return false;
  }
}

/** Postgres "undefined column": an optional column isn't there yet. */
const missingColumn = (e: { code?: string } | null) => e?.code === '42703';

/** Categories in menu order (name order before supabase/categories.sql); `managed` says whether the newer columns exist. */
export async function loadCategories(supabase: SupabaseClient) {
  const managed = await supabase.from('categories').select('id,name,slug,color,position,hidden').order('position').order('name');
  if (!missingColumn(managed.error)) return { rows: (managed.data ?? []) as ManagedCategory[], managed: true, error: managed.error };
  const basic = await supabase.from('categories').select('id,name,slug').order('name');
  return { rows: (basic.data ?? []) as Category[], managed: false, error: basic.error };
}
/** draft → review (submitted by a writer) → published. 'review' needs supabase/writers.sql. */
export type Status = 'draft' | 'review' | 'published';
export type Role = 'admin' | 'writer';

export type AdminArticle = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  category_id: string | null;
  author_id: string | null;
  /** Byline shown on the article. Only present once supabase/writers.sql has been run. */
  author_name?: string | null;
  /** Search and sharing fields. Only present once supabase/seo.sql has been run. */
  meta_description?: string | null;
  cover_alt?: string | null;
  cover_caption?: string | null;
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

const BASE_COLUMNS = 'id,title,slug,excerpt,content,cover_image_url,category_id,author_id,status,published_at,created_at,updated_at,categories(name,slug)';

/** Postgres "undefined column": the optional question/statement columns haven't been added yet. */
const isMissingColumn = (e: { code?: string } | null) => e?.code === '42703';

/**
 * Loads articles, with the optional columns the database has: question/statement (admin-upgrade.sql),
 * author_name (writers.sql) and the search fields (seo.sql).
 */
export async function loadArticles(supabase: SupabaseClient, id?: string) {
  const run = (columns: string) => {
    const q = supabase.from('articles').select(columns).order('created_at', { ascending: false });
    return id ? q.eq('id', id) : q;
  };
  let hasExtras = true;
  let hasAuthor = true;
  let hasSeo = true;
  let res = await run(`${BASE_COLUMNS},question,statement,author_name,meta_description,cover_alt,cover_caption`);
  if (isMissingColumn(res.error)) {
    hasSeo = false;
    res = await run(`${BASE_COLUMNS},question,statement,author_name`);
  }
  if (isMissingColumn(res.error)) {
    hasAuthor = false;
    res = await run(`${BASE_COLUMNS},question,statement`);
  }
  if (isMissingColumn(res.error)) {
    hasExtras = false;
    res = await run(BASE_COLUMNS);
  }
  return { rows: (res.data ?? []) as unknown as AdminArticle[], error: res.error, hasExtras, hasAuthor, hasSeo };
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
