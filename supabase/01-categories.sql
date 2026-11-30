-- 01 · Categories: editable records, not a fixed list (PRD section 11).
-- Safe to run again: existing rows are left as they are.

create table if not exists public.categories (
  id         text primary key,             -- e.g. 'branding'
  name       text not null,
  icon       text not null,                -- icon key used by the front end
  sort       int  not null default 0
);

insert into public.categories (id, name, icon, sort) values
  ('branding', 'Branding', 'branding', 1),
  ('editorial', 'Editorial', 'editorial', 2),
  ('motion', 'Motion & Animation', 'motion', 3),
  ('advertising', 'Advertising', 'advertising', 4),
  ('illustration', 'Illustration', 'illustration', 5),
  ('uiux', 'UI/UX', 'uiux', 6)
on conflict (id) do nothing;
