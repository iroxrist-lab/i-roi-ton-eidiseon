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
--
-- Exempting one account (password only, no QR code), from the SQL Editor only:
--   insert into public.mfa_exemptions (user_id) select id from auth.users where email = '...' on conflict do nothing;
-- and to require 2FA again:
--   delete from public.mfa_exemptions where user_id = (select id from auth.users where email = '...');

-- 0. Accounts that may skip two-factor login. Closed to the API: only the SQL Editor can change it.
create table if not exists public.mfa_exemptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.mfa_exemptions enable row level security;
revoke all on public.mfa_exemptions from anon, authenticated;

-- The admin page asks this to decide whether to show the QR / code screen.
create or replace function public.roi_mfa_exempt() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.mfa_exemptions where user_id = auth.uid());
$$;
revoke all on function public.roi_mfa_exempt() from public, anon;
grant execute on function public.roi_mfa_exempt() to authenticated;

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

-- 1. Admin check used by the comment functions and the newer policies: role 'admin' and a
--    session that passed two-factor login. Same definition as in schema.sql and comments.sql.
create or replace function public.roi_is_admin() returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or to_regclass('public.profiles') is null then
    return false;
  end if;
  if not public.roi_session_ok() then
    return false;
  end if;
  return exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
end $$;

-- 2. Restrictive policies. Postgres combines these with AND on top of every existing policy,
--    so older admin policies that check profiles.role directly also need two-factor login
--    (or an exemption). Readers (anon) are not affected. Recreated on every run.
drop policy if exists "Unpublished articles need two-factor login" on public.articles;
create policy "Unpublished articles need two-factor login" on public.articles as restrictive for select to authenticated
  using (status = 'published' or public.roi_session_ok());
drop policy if exists "Creating articles needs two-factor login" on public.articles;
create policy "Creating articles needs two-factor login" on public.articles as restrictive for insert to authenticated
  with check (public.roi_session_ok());
drop policy if exists "Editing articles needs two-factor login" on public.articles;
create policy "Editing articles needs two-factor login" on public.articles as restrictive for update to authenticated
  using (public.roi_session_ok()) with check (public.roi_session_ok());
drop policy if exists "Deleting articles needs two-factor login" on public.articles;
create policy "Deleting articles needs two-factor login" on public.articles as restrictive for delete to authenticated
  using (public.roi_session_ok());
drop policy if exists "Uploading article images needs two-factor login" on storage.objects;
create policy "Uploading article images needs two-factor login" on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'article-images' or public.roi_session_ok());
drop policy if exists "Replacing article images needs two-factor login" on storage.objects;
create policy "Replacing article images needs two-factor login" on storage.objects as restrictive for update to authenticated
  using (bucket_id <> 'article-images' or public.roi_session_ok()) with check (bucket_id <> 'article-images' or public.roi_session_ok());
drop policy if exists "Deleting article images needs two-factor login" on storage.objects;
create policy "Deleting article images needs two-factor login" on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'article-images' or public.roi_session_ok());

notify pgrst, 'reload schema';
