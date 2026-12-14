-- Initial schema for Η Ροή των Ειδήσεων
create extension if not exists pgcrypto;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  summary text not null,
  content text not null default '',
  image_url text,
  category_id uuid references public.categories(id) on delete set null,
  author_name text not null default 'Συντακτική ομάδα',
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index articles_published_at_idx on public.articles(published_at desc) where status='published';
create index articles_category_id_idx on public.articles(category_id);

alter table public.categories enable row level security;
alter table public.articles enable row level security;

-- Public can read categories and published articles only.
create policy "Public read categories" on public.categories for select using (true);
create policy "Public read published articles" on public.articles for select using (status='published');

-- Do not add public write policies. Admin writes should be performed by an authenticated
-- server-side route after checking the user's role. Never expose the service-role key.
