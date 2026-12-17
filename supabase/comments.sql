-- Shared conversations: comments, likes and "Where do you stand?" votes.
-- Run once in Supabase → SQL Editor, in the project the site uses (egjgdnjzgrnapcwbbnqz). Safe to run again.
--
-- Visitors don't sign in. Each browser keeps a random key; the database stores only its hash,
-- which identifies "your" comments, likes and vote. The tables can't be read or written
-- directly: everything goes through the functions below, which validate input and never
-- return the hashes. Admins (profiles.role = 'admin') can remove any comment, and their
-- comments are marked as from the newsroom.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  article_slug text not null,
  parent_id uuid references public.comments (id) on delete cascade,
  author_name text not null check (char_length(author_name) between 2 and 40),
  body text not null check (char_length(body) between 2 and 1000),
  newsroom boolean not null default false,
  device_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists comments_article_idx on public.comments (article_slug, created_at);
create index if not exists comments_device_idx on public.comments (device_hash, created_at);

create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  device_hash text not null,
  created_at timestamptz not null default now(),
  primary key (comment_id, device_hash)
);

create table if not exists public.stance_votes (
  article_slug text not null,
  device_hash text not null,
  stance text not null check (stance in ('agree', 'disagree', 'unsure')),
  updated_at timestamptz not null default now(),
  primary key (article_slug, device_hash)
);

-- No policies: no direct access for visitors. The functions below run as the owner.
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;
alter table public.stance_votes enable row level security;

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

-- True for signed-in admins (profiles.role = 'admin') who passed two-factor login; false if there is no profiles table.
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

create or replace function public.roi_device_hash(p_token text) returns text
language plpgsql immutable set search_path = public, extensions as $$
begin
  if p_token is null or char_length(p_token) not between 20 and 100 then
    raise exception 'invalid_token' using errcode = '22023';
  end if;
  return encode(extensions.digest(p_token, 'sha256'), 'hex');
end $$;

-- Everything a post page needs, in one call.
create or replace function public.get_conversation(p_slug text, p_token text default null) returns json
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  me text := case when p_token is null then null else public.roi_device_hash(p_token) end;
begin
  return json_build_object(
    'comments', coalesce((
      select json_agg(json_build_object(
        'id', c.id,
        'parent_id', c.parent_id,
        'author_name', c.author_name,
        'body', c.body,
        'newsroom', c.newsroom,
        'created_at', c.created_at,
        'likes', (select count(*) from public.comment_likes l where l.comment_id = c.id),
        'liked', me is not null and exists (select 1 from public.comment_likes l where l.comment_id = c.id and l.device_hash = me),
        'mine', me is not null and c.device_hash = me
      ) order by c.created_at)
      from public.comments c where c.article_slug = p_slug), '[]'::json),
    'stance', (
      select json_build_object(
        'agree', count(*) filter (where stance = 'agree'),
        'disagree', count(*) filter (where stance = 'disagree'),
        'unsure', count(*) filter (where stance = 'unsure'))
      from public.stance_votes where article_slug = p_slug),
    'my_stance', (select stance from public.stance_votes where article_slug = p_slug and device_hash = me),
    'can_moderate', public.roi_is_admin()
  );
end $$;

create or replace function public.add_comment(p_slug text, p_parent uuid, p_name text, p_body text, p_token text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  me text := public.roi_device_hash(p_token);
  name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  body text := btrim(coalesce(p_body, ''));
  parent public.comments;
  new_id uuid;
begin
  if not exists (select 1 from public.articles where slug = p_slug and status = 'published') then
    raise exception 'article_not_found' using errcode = 'P0002';
  end if;
  if char_length(name) not between 2 and 40 then raise exception 'invalid_name' using errcode = '22023'; end if;
  if char_length(body) not between 2 and 1000 then raise exception 'invalid_body' using errcode = '22023'; end if;
  if p_parent is not null then
    select * into parent from public.comments where id = p_parent;
    if parent.id is null or parent.article_slug <> p_slug then raise exception 'invalid_parent' using errcode = '22023'; end if;
    -- One level of replies: a reply to a reply joins the same thread.
    if parent.parent_id is not null then p_parent := parent.parent_id; end if;
  end if;
  -- Basic flood protection per browser.
  if (select count(*) from public.comments where device_hash = me and created_at > now() - interval '1 minute') >= 5
     or (select count(*) from public.comments where device_hash = me and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  insert into public.comments (article_slug, parent_id, author_name, body, newsroom, device_hash)
  values (p_slug, p_parent, name, body, public.roi_is_admin(), me)
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.delete_comment(p_id uuid, p_token text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare
  me text := public.roi_device_hash(p_token);
begin
  delete from public.comments where id = p_id and (device_hash = me or public.roi_is_admin());
  return found;
end $$;

create or replace function public.toggle_comment_like(p_comment uuid, p_token text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare
  me text := public.roi_device_hash(p_token);
begin
  delete from public.comment_likes where comment_id = p_comment and device_hash = me;
  if found then return false; end if;
  insert into public.comment_likes (comment_id, device_hash) values (p_comment, me);
  return true;
end $$;

create or replace function public.set_stance(p_slug text, p_stance text, p_token text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  me text := public.roi_device_hash(p_token);
begin
  if not exists (select 1 from public.articles where slug = p_slug and status = 'published') then
    raise exception 'article_not_found' using errcode = 'P0002';
  end if;
  insert into public.stance_votes (article_slug, device_hash, stance) values (p_slug, me, p_stance)
  on conflict (article_slug, device_hash) do update set stance = excluded.stance, updated_at = now();
end $$;

-- Comment counts for the feed.
create or replace function public.get_comment_counts(p_slugs text[]) returns table (article_slug text, total bigint)
language sql stable security definer set search_path = public as $$
  select c.article_slug, count(*) from public.comments c where c.article_slug = any (p_slugs) group by c.article_slug;
$$;

revoke all on function public.roi_device_hash(text) from public;
grant execute on function public.get_conversation(text, text) to anon, authenticated;
grant execute on function public.add_comment(text, uuid, text, text, text) to anon, authenticated;
grant execute on function public.delete_comment(uuid, text) to anon, authenticated;
grant execute on function public.toggle_comment_like(uuid, text) to anon, authenticated;
grant execute on function public.set_stance(text, text, text) to anon, authenticated;
grant execute on function public.get_comment_counts(text[]) to anon, authenticated;

notify pgrst, 'reload schema';
