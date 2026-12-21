-- Database schema for Η Ροή: categories, articles, admin profiles and the article-images bucket.
-- Matches the live Supabase project. Safe to run more than once.
-- Run order: schema.sql, admin-upgrade.sql, comments.sql, new-categories.sql, admin-mfa.sql, writers.sql, seo.sql, categories.sql, push.sql, breaking.sql
-- (docker/scripts/migrate.sh runs them in this order on every `docker compose up`).

create extension if not exists pgcrypto with schema extensions;

-- ── Tables ──────────────────────────────────────────────────────────────────

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- One row per signed-in user; role 'admin' gives access to /admin.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'user',
  created_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  content text not null default '',
  cover_image_url text,
  category_id uuid references public.categories (id) on delete set null,
  author_id uuid references auth.users (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_published_idx on public.articles (published_at desc) where status = 'published';
create index if not exists articles_category_idx on public.articles (category_id);

-- True when the signed-in session may make admin/writer changes: it passed two-factor login (aal2),
-- or the account is listed in public.mfa_exemptions (see admin-mfa.sql). Same in schema.sql, comments.sql, admin-mfa.sql.
create or replace function public.roi_session_ok() returns boolean
language plpgsql stable security definer set search_path = public as $$
declare ok boolean := false;
begin
  if auth.uid() is null then
    return false;
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') = 'aal2' then
    return true;
  end if;
  if to_regclass('public.mfa_exemptions') is not null then
    execute 'select exists (select 1 from public.mfa_exemptions where user_id = $1)' into ok using auth.uid();
  end if;
  return ok;
end $$;

-- True for signed-in admins who passed two-factor login. Security definer, so policies can call it without RLS on profiles.
-- (supabase/comments.sql defines the same function.)
create or replace function public.roi_is_admin() returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or to_regclass('public.profiles') is null then
    return false;
  end if;
  -- Admin rights only count after two-factor login (see admin-mfa.sql).
  if not public.roi_session_ok() then
    return false;
  end if;
  return exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
end $$;

-- ── Access ──────────────────────────────────────────────────────────────────
-- New tables are closed to the API roles by default; grant only what the site uses.
-- Row level security then limits writes to admins.

alter table public.categories enable row level security;
alter table public.profiles enable row level security;
alter table public.articles enable row level security;

grant select on public.categories to anon, authenticated;
grant select on public.articles to anon, authenticated;
grant insert, update, delete on public.articles to authenticated;
grant select on public.profiles to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'categories' and policyname = 'Public read categories') then
    create policy "Public read categories" on public.categories for select using (true);
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Public read published articles') then
    create policy "Public read published articles" on public.articles for select using (status = 'published');
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Admins read all articles') then
    create policy "Admins read all articles" on public.articles for select to authenticated using (public.roi_is_admin());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Admins create articles') then
    create policy "Admins create articles" on public.articles for insert to authenticated with check (public.roi_is_admin());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Admins update articles') then
    create policy "Admins update articles" on public.articles for update to authenticated
      using (public.roi_is_admin()) with check (public.roi_is_admin());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'profiles' and policyname = 'Users read their own profile') then
    create policy "Users read their own profile" on public.profiles for select to authenticated using (id = auth.uid());
  end if;
end $$;

-- ── Cover images ────────────────────────────────────────────────────────────
-- Public bucket: anyone can view images through their public URL; only admins can upload or replace them.
-- Admins also need to read the file records: Storage looks a file up before replacing or deleting it.
-- (Deleting is added by admin-upgrade.sql.)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('article-images', 'article-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'])
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Admins read article images') then
    create policy "Admins read article images" on storage.objects for select to authenticated
      using (bucket_id = 'article-images' and public.roi_is_admin());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Admins upload article images') then
    create policy "Admins upload article images" on storage.objects for insert to authenticated
      with check (bucket_id = 'article-images' and public.roi_is_admin());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Admins update article images') then
    create policy "Admins update article images" on storage.objects for update to authenticated
      using (bucket_id = 'article-images' and public.roi_is_admin());
  end if;
end $$;

-- ── Sections ────────────────────────────────────────────────────────────────
-- The original sections. new-categories.sql adds Lifestyle, Αστυνομικά and Social Media.

insert into public.categories (name, slug)
select v.name, v.slug
from (values
  ('Ελλάδα', 'ellada'),
  ('Κόσμος', 'kosmos'),
  ('Πολιτική', 'politiki'),
  ('Οικονομία', 'oikonomia'),
  ('Κοινωνία', 'koinonia'),
  ('Τεχνολογία', 'texnologia'),
  ('Αθλητισμός', 'athlitismos'),
  ('Πολιτισμός', 'politismos')
) as v(name, slug)
where not exists (select 1 from public.categories c where c.slug = v.slug);

-- Make the API see changes straight away.
notify pgrst, 'reload schema';
