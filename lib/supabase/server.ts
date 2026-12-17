import { createClient } from '@supabase/supabase-js';

/**
 * Server-side client. In Docker, SUPABASE_INTERNAL_URL points to the Supabase gateway inside the
 * Docker network, so these requests don't go out to the public domain and back.
 */
export function createSupabaseServerClient() {
  const url = process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
