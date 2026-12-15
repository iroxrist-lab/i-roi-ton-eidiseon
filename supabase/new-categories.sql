-- Adds the Lifestyle, Αστυνομικά and Social Media categories so the admin editor can assign them.
-- Safe to run more than once.
insert into public.categories (name, slug)
select v.name, v.slug
from (values ('Lifestyle', 'lifestyle'), ('Αστυνομικά', 'astynomika'), ('Social Media', 'social-media')) as v(name, slug)
where not exists (select 1 from public.categories c where c.slug = v.slug);
