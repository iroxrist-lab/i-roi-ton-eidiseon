-- Push notifications: readers who turn on the bell in the header get an alert when an admin sends
-- one for an article. Safe to run more than once. Run after admin-mfa.sql.
--
-- Nobody can read the subscriptions through the API. Readers add or remove their own browser through
-- two functions; only a signed-in admin (two-factor login) can send, through /api/push.

-- ── Subscriptions ───────────────────────────────────────────────────────────
-- One row per browser. The endpoint is the address of the browser's push service (Google, Mozilla,
-- Apple, Microsoft); the keys encrypt the message so only that browser can read it.

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  -- Only the known push services, so the site never sends requests anywhere else.
  constraint push_subscriptions_endpoint_check check (
    char_length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'
  ),
  constraint push_subscriptions_keys_check check (
    p256dh ~ '^[A-Za-z0-9_-]{80,100}={0,2}$' and auth ~ '^[A-Za-z0-9_-]{16,32}={0,2}$'
  )
);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;

-- ── Sent notifications ──────────────────────────────────────────────────────
-- At most one notification per article. Deleting the article removes its row.

create table if not exists public.push_sends (
  article_id uuid primary key references public.articles (id) on delete cascade,
  sent_at timestamptz not null default now(),
  recipients integer
);

alter table public.push_sends enable row level security;
revoke all on public.push_sends from anon, authenticated;
grant select on public.push_sends to authenticated;

drop policy if exists "Admins see sent notifications" on public.push_sends;
create policy "Admins see sent notifications" on public.push_sends for select to authenticated
  using (public.roi_is_admin());

-- ── Readers: turn the bell on or off ────────────────────────────────────────

create or replace function public.roi_push_subscribe(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.push_subscriptions (endpoint, p256dh, auth)
  values (p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

create or replace function public.roi_push_unsubscribe(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;

-- ── Admins: send ────────────────────────────────────────────────────────────

-- How many browsers would get a notification.
create or replace function public.roi_push_count() returns integer
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.roi_is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return (select count(*) from public.push_subscriptions);
end $$;

-- Claims the article's one notification. Returns the article only if it is published and nothing was
-- sent for it yet, so two clicks can't send twice.
create or replace function public.roi_push_start(p_article uuid)
returns table (title text, slug text, excerpt text, cover_image_url text)
language plpgsql security definer set search_path = public as $$
begin
  if not public.roi_is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  insert into public.push_sends (article_id)
  select a.id from public.articles a where a.id = p_article and a.status = 'published'
  on conflict (article_id) do nothing;
  if not found then
    return;
  end if;
  return query select a.title, a.slug, a.excerpt, a.cover_image_url from public.articles a where a.id = p_article;
end $$;

-- Every browser to send to (only after roi_push_start).
create or replace function public.roi_push_targets()
returns table (endpoint text, p256dh text, auth text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.roi_is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  return query select s.endpoint, s.p256dh, s.auth from public.push_subscriptions s;
end $$;

-- Records how many got it and forgets browsers whose push service says they are gone.
create or replace function public.roi_push_finish(p_article uuid, p_recipients integer, p_gone text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.roi_is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  update public.push_sends set recipients = p_recipients where article_id = p_article;
  delete from public.push_subscriptions where endpoint = any (coalesce(p_gone, '{}'));
end $$;

revoke execute on function public.roi_push_subscribe(text, text, text) from public, anon, authenticated;
revoke execute on function public.roi_push_unsubscribe(text) from public, anon, authenticated;
revoke execute on function public.roi_push_count() from public, anon, authenticated;
revoke execute on function public.roi_push_start(uuid) from public, anon, authenticated;
revoke execute on function public.roi_push_targets() from public, anon, authenticated;
revoke execute on function public.roi_push_finish(uuid, integer, text[]) from public, anon, authenticated;

grant execute on function public.roi_push_subscribe(text, text, text) to anon, authenticated;
grant execute on function public.roi_push_unsubscribe(text) to anon, authenticated;
grant execute on function public.roi_push_count() to authenticated;
grant execute on function public.roi_push_start(uuid) to authenticated;
grant execute on function public.roi_push_targets() to authenticated;
grant execute on function public.roi_push_finish(uuid, integer, text[]) to authenticated;

-- Make the API see changes straight away.
notify pgrst, 'reload schema';
