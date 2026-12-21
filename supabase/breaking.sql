-- Breaking-news banner: a red bar at the top of every page of the site, switched on and off from
-- /admin/breaking. Safe to run more than once. Run after admin-mfa.sql.
--
-- One row (id = 1). Readers see it only while it is on and not past its end time; only admins,
-- signed in with two-factor login, can change it.

create table if not exists public.breaking_news (
  id smallint primary key default 1,
  text text not null default '',
  link text,
  active boolean not null default false,
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint breaking_news_single check (id = 1),
  constraint breaking_news_text_check check (char_length(btrim(text)) <= 160 and (not active or char_length(btrim(text)) >= 5)),
  -- A page of the site (/article/...) or a full https:// address.
  constraint breaking_news_link_check check (link is null or (char_length(link) <= 500 and link ~ '^(/[^[:space:]]*|https://[^[:space:]]+)$'))
);

insert into public.breaking_news (id) values (1) on conflict (id) do nothing;

alter table public.breaking_news enable row level security;
revoke all on public.breaking_news from anon, authenticated;
grant select on public.breaking_news to anon, authenticated;
grant update (text, link, active, expires_at, updated_at) on public.breaking_news to authenticated;

drop policy if exists "Anyone sees the banner while it is on" on public.breaking_news;
create policy "Anyone sees the banner while it is on" on public.breaking_news for select to anon, authenticated
  using (active and (expires_at is null or expires_at > now()));

drop policy if exists "Admins see the banner" on public.breaking_news;
create policy "Admins see the banner" on public.breaking_news for select to authenticated
  using (public.roi_is_admin());

drop policy if exists "Admins change the banner" on public.breaking_news;
create policy "Admins change the banner" on public.breaking_news for update to authenticated
  using (public.roi_is_admin()) with check (public.roi_is_admin());

-- Make the API see changes straight away.
notify pgrst, 'reload schema';
