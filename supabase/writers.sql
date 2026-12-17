-- Writers (role 'writer'), author names on articles and the admin Team page.
-- Run once in Supabase → SQL Editor, after admin-mfa.sql. Safe to run again.
--
-- Writers write their own articles and submit them for approval ('review'); only admins publish.
-- Like admins, writers need two-factor login before the database accepts their changes.

-- 1. Columns: the name shown on a writer's articles, and the byline stored with each article.
alter table public.profiles add column if not exists display_name text;
alter table public.articles add column if not exists author_name text;

-- 2. Article status: draft → review (submitted by a writer) → published.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.articles'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%' and conname <> 'articles_status_check_v2'
  loop
    execute format('alter table public.articles drop constraint %I', c.conname);
  end loop;
  if not exists (select 1 from pg_constraint where conrelid = 'public.articles'::regclass and conname = 'articles_status_check_v2') then
    alter table public.articles add constraint articles_status_check_v2 check (status in ('draft', 'review', 'published'));
  end if;
end $$;

-- 2b. Profile roles: user, writer, admin. Replaces any older role check (e.g. one allowing only user/admin).
--     "not valid": the rule applies to new and changed rows, so an older role value on an existing
--     row doesn't stop this script (list them with: select role, count(*) from public.profiles group by role).
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.profiles'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%' and conname <> 'profiles_role_check_v2'
  loop
    execute format('alter table public.profiles drop constraint %I', c.conname);
  end loop;
  if not exists (select 1 from pg_constraint where conrelid = 'public.profiles'::regclass and conname = 'profiles_role_check_v2') then
    alter table public.profiles add constraint profiles_role_check_v2 check (role in ('user', 'writer', 'admin')) not valid;
  end if;
end $$;

-- 3. True for signed-in writers who passed two-factor login.
create or replace function public.roi_is_writer() returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    return false;
  end if;
  return exists (select 1 from public.profiles where id = auth.uid() and role = 'writer');
end $$;

-- 4. What writers may do with articles: only their own, and never publish.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Writers read their own articles') then
    create policy "Writers read their own articles" on public.articles for select to authenticated
      using (author_id = auth.uid() and public.roi_is_writer());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Writers create unpublished articles') then
    create policy "Writers create unpublished articles" on public.articles for insert to authenticated
      with check (author_id = auth.uid() and status in ('draft', 'review') and public.roi_is_writer());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Writers edit their own unpublished articles') then
    create policy "Writers edit their own unpublished articles" on public.articles for update to authenticated
      using (author_id = auth.uid() and status in ('draft', 'review') and public.roi_is_writer())
      with check (author_id = auth.uid() and status in ('draft', 'review') and public.roi_is_writer());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Writers delete their own drafts') then
    create policy "Writers delete their own drafts" on public.articles for delete to authenticated
      using (author_id = auth.uid() and status in ('draft', 'review') and public.roi_is_writer());
  end if;

  -- Writers' images live in a folder named after their user id (the editor uploads to <user id>/...).
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Writers read their own article images') then
    create policy "Writers read their own article images" on storage.objects for select to authenticated
      using (bucket_id = 'article-images' and (storage.foldername(name))[1] = auth.uid()::text and public.roi_is_writer());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Writers upload their own article images') then
    create policy "Writers upload their own article images" on storage.objects for insert to authenticated
      with check (bucket_id = 'article-images' and (storage.foldername(name))[1] = auth.uid()::text and public.roi_is_writer());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Writers delete their own article images') then
    create policy "Writers delete their own article images" on storage.objects for delete to authenticated
      using (bucket_id = 'article-images' and (storage.foldername(name))[1] = auth.uid()::text and public.roi_is_writer());
  end if;
end $$;

-- 5. Team page (admins only): list the admins and writers, and give an existing account a role and name.
create or replace function public.roi_list_members()
returns table (id uuid, email text, role text, display_name text, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.roi_is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, p.role, p.display_name, u.last_sign_in_at
    from public.profiles p join auth.users u on u.id = p.id
    where p.role in ('admin', 'writer')
    order by p.role, coalesce(p.display_name, u.email::text);
end $$;

create or replace function public.roi_set_member(p_email text, p_role text, p_display_name text)
returns uuid
language plpgsql volatile security definer set search_path = public, auth as $$
declare
  target uuid;
  name text := nullif(btrim(regexp_replace(coalesce(p_display_name, ''), '\s+', ' ', 'g')), '');
begin
  if not public.roi_is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_role not in ('admin', 'writer', 'user') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  if name is not null and char_length(name) > 80 then
    raise exception 'name too long' using errcode = '22001';
  end if;
  select u.id into target from auth.users u where lower(u.email) = lower(btrim(p_email)) limit 1;
  if target is null then
    raise exception 'no account' using errcode = 'P0002';
  end if;
  -- An admin can't remove their own admin role, so the site always keeps at least one admin.
  if target = auth.uid() and p_role <> 'admin' then
    raise exception 'own role' using errcode = '42501';
  end if;
  insert into public.profiles (id, role, display_name) values (target, p_role, name)
  on conflict (id) do update set role = excluded.role, display_name = excluded.display_name;
  return target;
end $$;

revoke all on function public.roi_list_members() from public, anon;
revoke all on function public.roi_set_member(text, text, text) from public, anon;
grant execute on function public.roi_list_members() to authenticated;
grant execute on function public.roi_set_member(text, text, text) to authenticated;

notify pgrst, 'reload schema';
