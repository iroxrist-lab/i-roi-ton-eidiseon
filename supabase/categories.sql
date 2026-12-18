-- Lets admins manage the site's categories from /admin/categories: name, colour, menu order, and
-- whether a category shows on the site. Safe to run more than once.
-- Run after schema.sql, new-categories.sql and admin-mfa.sql.

-- ── Columns ─────────────────────────────────────────────────────────────────

alter table public.categories add column if not exists color text;
alter table public.categories add column if not exists position integer;
alter table public.categories add column if not exists hidden boolean not null default false;

-- The colours and order the site used before this script, so nothing changes on the site.
update public.categories c
set color = coalesce(c.color, v.color), position = coalesce(c.position, v.position)
from (values
  ('ellada', '#2f6db5', 10),
  ('kosmos', '#2b8a8a', 20),
  ('politiki', '#e0185f', 30),
  ('oikonomia', '#c58a1e', 40),
  ('koinonia', '#7a5ba8', 50),
  ('texnologia', '#4b8fd6', 60),
  ('athlitismos', '#3f9a5c', 70),
  ('politismos', '#b8507e', 80),
  ('lifestyle', '#d9739b', 90),
  ('astynomika', '#3d4a63', 100),
  ('social-media', '#2fa3c7', 110)
) as v(slug, color, position)
where c.slug = v.slug and (c.color is null or c.position is null);

-- Any other category goes last, in name order, with the site's accent red.
update public.categories c
set color = coalesce(c.color, '#e0185f'), position = coalesce(c.position, 1000 + n.rn * 10)
from (select id, row_number() over (order by name) as rn from public.categories where position is null or color is null) n
where c.id = n.id;

alter table public.categories alter column color set default '#e0185f';
alter table public.categories alter column color set not null;
alter table public.categories alter column position set default 1000;
alter table public.categories alter column position set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'categories_color_check') then
    alter table public.categories add constraint categories_color_check check (color ~ '^#[0-9a-fA-F]{6}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'categories_name_check') then
    alter table public.categories add constraint categories_name_check check (char_length(btrim(name)) between 2 and 40) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'categories_slug_check') then
    alter table public.categories add constraint categories_slug_check check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$') not valid;
  end if;
end $$;

-- ── Access ──────────────────────────────────────────────────────────────────
-- Everyone can read categories (schema.sql). Only admins, signed in with two-factor login, can
-- add, change or delete them. A category can be deleted only while no article uses it:
-- hide it instead to take it off the site and keep its articles' category.

grant insert, update, delete on public.categories to authenticated;

drop policy if exists "Admins add categories" on public.categories;
create policy "Admins add categories" on public.categories for insert to authenticated
  with check (public.roi_is_admin());

drop policy if exists "Admins edit categories" on public.categories;
create policy "Admins edit categories" on public.categories for update to authenticated
  using (public.roi_is_admin()) with check (public.roi_is_admin());

drop policy if exists "Admins delete unused categories" on public.categories;
create policy "Admins delete unused categories" on public.categories for delete to authenticated
  using (public.roi_is_admin() and not exists (select 1 from public.articles a where a.category_id = categories.id));

-- Make the API see changes straight away.
notify pgrst, 'reload schema';
