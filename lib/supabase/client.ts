import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

/** One shared browser client (admin session and conversations), or null when Supabase isn't configured. */
export function getSupabaseBrowser() {
  if (!url || !key) return null;
  client ??= createClient(url, key);
  return client;
}

export function createSupabaseBrowserClient() {
  const supabase = getSupabaseBrowser();
  if (!supabase) throw new Error('Λείπουν οι ρυθμίσεις σύνδεσης Supabase.');
  return supabase;
}
