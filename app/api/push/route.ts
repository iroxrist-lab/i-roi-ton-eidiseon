import { createClient } from '@supabase/supabase-js';
import webpush, { WebPushError } from 'web-push';
import { site } from '@/lib/site';

export const runtime = 'nodejs';
// Sending to a few thousand browsers takes a few seconds.
export const maxDuration = 60;

/** Only the push services of the main browsers (also checked by the database). */
const PUSH_HOSTS = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const BATCH = 50;

type Target = { endpoint: string; p256dh: string; auth: string };

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/**
 * Sends the notification for one published article to every reader who turned on the bell. Only a
 * signed-in admin, after two-factor login, may call it, and each article can be sent only once.
 */
export async function POST(request: Request) {
  const authorization = request.headers.get('authorization');
  const url = process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!authorization?.startsWith('Bearer ') || !url || !key) return Response.json({ error: 'unauthorized' }, { status: 401 });
  if (!publicKey || !privateKey) return Response.json({ error: 'not-configured' }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { articleId?: unknown } | null;
  const articleId = typeof body?.articleId === 'string' ? body.articleId : '';
  if (!/^[0-9a-f-]{36}$/i.test(articleId)) return Response.json({ error: 'bad-request' }, { status: 400 });

  // The database decides who may send: each function checks roi_is_admin() with the caller's login.
  const supabase = createClient(url, key, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const start = await supabase.rpc('roi_push_start', { p_article: articleId });
  if (start.error) return Response.json({ error: start.error.code === '42501' ? 'forbidden' : 'failed' }, { status: start.error.code === '42501' ? 403 : 500 });
  const article = (start.data as { title: string; slug: string; excerpt: string | null; cover_image_url: string | null }[] | null)?.[0];
  if (!article) return Response.json({ error: 'already-sent' }, { status: 409 });

  const targets = await supabase.rpc('roi_push_targets');
  if (targets.error) return Response.json({ error: 'failed' }, { status: 500 });

  const payload = JSON.stringify({
    title: cut(article.title, 120),
    body: cut(article.excerpt || site.name, 180),
    url: `/article/${article.slug}`,
    image: article.cover_image_url || undefined,
    tag: `article-${articleId}`,
  });
  const options = {
    // Push services want an https: contact for the sender; a local test site has none.
    vapidDetails: { subject: site.url.startsWith('https://') ? site.url : 'https://www.iroimedia.com', publicKey, privateKey },
    // News gets old: a phone that is off for more than 12 hours doesn't get it later.
    TTL: 12 * 60 * 60,
    urgency: 'high' as const,
  };

  let sent = 0;
  const gone: string[] = [];
  const list = ((targets.data ?? []) as Target[]).filter((t) => PUSH_HOSTS.test(new URL(t.endpoint).hostname));
  for (let i = 0; i < list.length; i += BATCH) {
    await Promise.all(
      list.slice(i, i + BATCH).map(async (t) => {
        try {
          await webpush.sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, payload, options);
          sent += 1;
        } catch (e) {
          // 404 / 410: the reader turned notifications off or the browser is gone.
          if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) gone.push(t.endpoint);
        }
      }),
    );
  }

  await supabase.rpc('roi_push_finish', { p_article: articleId, p_recipients: sent, p_gone: gone });
  return Response.json({ ok: true, sent, failed: list.length - sent - gone.length });
}
