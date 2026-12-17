-- Two-factor login for admins. Run once in Supabase → SQL Editor, after the other scripts. Safe to run again.
--
-- Admin changes (articles, article images, comment moderation) only work for sessions that
-- passed the authenticator-app code (JWT claim aal = 'aal2'). A password alone is not enough,
-- even when calling the API directly.
--
-- Order on an existing project: deploy the site version with the 2FA screen first, let each
-- admin sign in and scan the QR code, then run this script.
-- Lost phone: Supabase → Authentication → Users → the user → delete their MFA factor; at the
-- next login the admin page asks them to scan a new QR code.

-- 1. Admin check used by the comment functions and the newer policies: role 'admin' and a
--    session that passed two-factor login. Same definition as in schema.sql and comments.sql.
create or replace function public.roi_is_admin() returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or to_regclass('public.profiles') is null then
    return false;
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    return false;
  end if;
  return exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
end $$;

-- 2. Restrictive policies. Postgres combines these with AND on top of every existing policy,
--    so older admin policies that check profiles.role directly also need two-factor login.
--    Readers (anon) are not affected.
do $$
begin
  -- Articles: signed-in users without 2FA see only published articles and change nothing.
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Unpublished articles need two-factor login') then
    create policy "Unpublished articles need two-factor login" on public.articles as restrictive for select to authenticated
      using (status = 'published' or coalesce(auth.jwt() ->> 'aal', '') = 'aal2');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Creating articles needs two-factor login') then
    create policy "Creating articles needs two-factor login" on public.articles as restrictive for insert to authenticated
      with check (coalesce(auth.jwt() ->> 'aal', '') = 'aal2');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Editing articles needs two-factor login') then
    create policy "Editing articles needs two-factor login" on public.articles as restrictive for update to authenticated
      using (coalesce(auth.jwt() ->> 'aal', '') = 'aal2') with check (coalesce(auth.jwt() ->> 'aal', '') = 'aal2');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Deleting articles needs two-factor login') then
    create policy "Deleting articles needs two-factor login" on public.articles as restrictive for delete to authenticated
      using (coalesce(auth.jwt() ->> 'aal', '') = 'aal2');
  end if;

  -- Article images: uploading, replacing and deleting need 2FA. Other buckets are untouched.
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Uploading article images needs two-factor login') then
    create policy "Uploading article images needs two-factor login" on storage.objects as restrictive for insert to authenticated
      with check (bucket_id <> 'article-images' or coalesce(auth.jwt() ->> 'aal', '') = 'aal2');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Replacing article images needs two-factor login') then
    create policy "Replacing article images needs two-factor login" on storage.objects as restrictive for update to authenticated
      using (bucket_id <> 'article-images' or coalesce(auth.jwt() ->> 'aal', '') = 'aal2')
      with check (bucket_id <> 'article-images' or coalesce(auth.jwt() ->> 'aal', '') = 'aal2');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Deleting article images needs two-factor login') then
    create policy "Deleting article images needs two-factor login" on storage.objects as restrictive for delete to authenticated
      using (bucket_id <> 'article-images' or coalesce(auth.jwt() ->> 'aal', '') = 'aal2');
  end if;
end $$;

notify pgrst, 'reload schema';
