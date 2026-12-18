import { revalidatePath } from 'next/cache';
import { createClient } from '@supabase/supabase-js';

/**
 * Rebuilds every cached page now, so an admin's change (a published article, a category) shows at
 * once instead of within a minute or two. Only a signed-in admin, after two-factor login, may call it.
 */
export async function POST(request: Request) {
  const authorization = request.headers.get('authorization');
  const url = process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!authorization?.startsWith('Bearer ') || !url || !key) return Response.json({ ok: false }, { status: 401 });

  // The database decides: roi_is_admin() checks the caller's role and two-factor login.
  const supabase = createClient(url, key, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: isAdmin, error } = await supabase.rpc('roi_is_admin');
  if (error || isAdmin !== true) return Response.json({ ok: false }, { status: 403 });

  revalidatePath('/', 'layout');
  return Response.json({ ok: true });
}
