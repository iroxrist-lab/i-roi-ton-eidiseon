-- Run once in Supabase → SQL Editor, in the project the site uses (egjgdnjzgrnapcwbbnqz). Safe to run again.
-- Needs the profiles table (id, role) that the admin uses to check access.
-- Adds the conversation fields to articles and lets admins delete articles and images.

-- 1. "Question for the audience" and the "Where do you stand?" poll statement.
alter table public.articles add column if not exists question text;
alter table public.articles add column if not exists statement text;

-- 2. Admins (profiles.role = 'admin') can delete articles.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'articles' and policyname = 'Admins can delete articles') then
    create policy "Admins can delete articles" on public.articles for delete to authenticated
      using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
  end if;
end $$;

-- 3. Admins can delete images from the article-images bucket (old images are removed when replaced).
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Admins can delete article images') then
    create policy "Admins can delete article images" on storage.objects for delete to authenticated
      using (bucket_id = 'article-images' and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
  end if;
end $$;

-- Make the API see the new columns straight away.
notify pgrst, 'reload schema';
