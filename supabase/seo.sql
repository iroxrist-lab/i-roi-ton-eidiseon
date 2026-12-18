-- Search and sharing fields per article. Run once in Supabase → SQL Editor, after writers.sql. Safe to run again.
--
-- meta_description: the text Google shows under the title (falls back to the summary when empty).
-- cover_alt:        what the main photo shows, for screen readers and Google Images.
-- cover_caption:    optional caption or photo credit shown under the photo.

alter table public.articles add column if not exists meta_description text;
alter table public.articles add column if not exists cover_alt text;
alter table public.articles add column if not exists cover_caption text;

notify pgrst, 'reload schema';
