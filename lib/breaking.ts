// The breaking-news banner, as set on /admin/breaking (supabase/breaking.sql).
import { cache } from 'react';
import { createSupabaseServerClient } from './supabase/server';

export type BreakingNews = { text: string; link: string | null; updatedAt: string };

/** The banner while it is on; null when it is off, past its end time, or breaking.sql hasn't been run. */
export const getBreakingNews = cache(async (): Promise<BreakingNews | null> => {
  const supabase = createSupabaseServerClient();
  if (!supabase) return null;
  // The database only returns the row to readers while the banner is on.
  const { data, error } = await supabase.from('breaking_news').select('text,link,expires_at,updated_at').eq('id', 1).maybeSingle();
  if (error) {
    // 42P01 / PGRST205: the table isn't there yet.
    if (error.code !== '42P01' && error.code !== 'PGRST205') console.error('Supabase breaking news:', error.message);
    return null;
  }
  if (!data?.text || (data.expires_at && new Date(data.expires_at) <= new Date())) return null;
  return { text: data.text, link: data.link, updatedAt: data.updated_at };
});
