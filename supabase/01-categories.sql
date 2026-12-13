-- 01 · Categories: editable records, not a fixed list (PRD section 11).
-- Safe to run again: existing rows are left as they are.

create table if not exists public.categories (
  id         text primary key,             -- e.g. 'branding'
  name       text not null,
  icon       text not null,                -- icon key used by the front end
  sort       int  not null default 0
);

insert into public.categories (id, name, icon, sort) values
  ('branding', 'Branding', 'editorial', 1),
  ('editorial', 'Editorial', 'illustration', 2),
  ('motion', 'Motion & Animation', 'motion', 3),
  ('illustration', 'Illustration', 'branding', 4),
  ('uiux', 'UI/UX', 'uiux', 5)
on conflict (id) do nothing;

-- Changed later: Advertising is gone (2026-12-03; 02-studios.sql moves its studios off
-- it), and the icons of Branding, Editorial and Illustration were swapped round twice
-- (2026-12-03, 2026-12-13). The icon keys name the files in
-- src/assets/category-icons, whose names do not match their pictures: 'editorial' is a
-- tag (Branding), 'illustration' an open book (Editorial), 'branding' a brush
-- (Illustration).
update public.categories set icon = 'editorial' where id = 'branding';
update public.categories set icon = 'illustration' where id = 'editorial';
update public.categories set icon = 'branding', sort = 4 where id = 'illustration';
update public.categories set sort = 5 where id = 'uiux';
