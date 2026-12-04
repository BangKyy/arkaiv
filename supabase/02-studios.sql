-- 02 · Studios, their extra categories, and the updated_at stamp. Needs 01.
-- Safe to run again: `create table if not exists` skips existing tables, so columns
-- added after the first release are also listed under "Added later" below.

create table if not exists public.studios (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  code              text unique,           -- area code + running number, e.g. 'P-SUB-01' (book numbering)
  name              text not null,
  -- Only the name is always required. Area, coordinates and primary category (the map's pin)
  -- may wait while a studio is a draft; studios_publishable below requires them to publish.
  description       text check (char_length(description) <= 300),
  about             text,
  founded_year      smallint check (founded_year between 1900 and 2100),
  studio_type       text,                  -- e.g. 'Kantor Perusahaan', shown as "Jenis"
  primary_category  text references public.categories (id),
  specialties       text[] not null default '{}',
  address           text,
  area              text check (area in ('pusat', 'utara', 'timur', 'selatan', 'barat')),
  lat               double precision,
  lng               double precision,
  website           text,
  instagram         text,                  -- stored as handle, shown as link
  contact_email     text,                  -- publish only with the studio's consent
  contact_whatsapp  text,                  -- publish only with the studio's consent
  contact_phone     text,                  -- publish only with the studio's consent
  opening_hours     text,                  -- free text; each line is shown on its own row
  accent            text check (accent ~ '^c(0[1-9]|1[0-2])$'),
  logo_url          text,
  cover_url         text,
  people            jsonb not null default '[]',   -- [{ "name", "role", "photo"?, "internship"? }]
  approaches        jsonb not null default '[]',   -- [{ "title", "body"? }] (Pendekatan & Proses)
  approach          text,
  process           jsonb not null default '[]',   -- ["step 1", "step 2", ...] (Pendekatan & Proses)
  projects          jsonb not null default '[]',   -- [{ "title", "year", "category", "description"?, "url"?, "image"? }]
  photos            jsonb not null default '[]',   -- [{ "src", "alt", "tag": People|Environment|Activity|Process|Work }]
  status            text not null default 'draft' check (status in ('draft', 'published', 'needs_review')),
  -- Label on the profile (Figma "Profiles"): set by admins only.
  verification      text not null default 'unverified' check (verification in ('adgi', 'admin', 'unverified', 'danger')),
  like_count        integer not null default 0,    -- kept by react_to_studio() (08-reactions.sql)
  dislike_count     integer not null default 0,
  view_count        integer not null default 0,    -- kept by record_profile_view() (09-views.sql)
  source           text not null,                 -- where the record came from (internal)
  last_verified     date,                          -- internal; shown on profiles
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Added later (2026-11-30): approaches as a list of headline + text.
alter table public.studios add column if not exists approaches jsonb not null default '[]';

-- Added later (2026-12-02): verification label, and like / dislike counts.
alter table public.studios add column if not exists verification text not null default 'unverified'
  check (verification in ('adgi', 'admin', 'unverified', 'danger'));
alter table public.studios add column if not exists like_count integer not null default 0;
alter table public.studios add column if not exists dislike_count integer not null default 0;

-- Added later (2026-12-04): profile visit count.
alter table public.studios add column if not exists view_count integer not null default 0;

-- Added later (2026-12-02): drafts may be incomplete; publishing needs only the map's pin
-- (area, coordinates, primary category). Description, address and website / Instagram are
-- optional, so the old studios_has_public_link rule goes.
alter table public.studios alter column description drop not null;
alter table public.studios alter column address drop not null;
alter table public.studios alter column area drop not null;
alter table public.studios alter column lat drop not null;
alter table public.studios alter column lng drop not null;
alter table public.studios alter column primary_category drop not null;
alter table public.studios drop constraint if exists studios_has_public_link;
alter table public.studios drop constraint if exists studios_publishable;
alter table public.studios add constraint studios_publishable check (
  status <> 'published'
  or (area is not null and lat is not null and lng is not null and primary_category is not null)
);

-- Additional categories (the primary one lives on studios.primary_category).
-- PRD section 11: one primary plus up to two others.
create table if not exists public.studio_categories (
  studio_id    uuid not null references public.studios (id) on delete cascade,
  category_id  text not null references public.categories (id),
  primary key (studio_id, category_id)
);

-- A like, dislike or visit is not an edit, so it leaves updated_at alone.
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if to_jsonb(new) - array['like_count', 'dislike_count', 'view_count', 'updated_at']
     is distinct from to_jsonb(old) - array['like_count', 'dislike_count', 'view_count', 'updated_at'] then
    new.updated_at = now();
  end if;
  return new;
end $$;

drop trigger if exists studios_touch on public.studios;
create trigger studios_touch before update on public.studios
  for each row execute function public.touch_updated_at();

-- Removed later (2026-12-03): the Advertising category. Its studios keep their other
-- categories: the first of them (in the categories' order) becomes the primary one, and a
-- draft with no other category is left without one. Start Friday Asia, a brand consultant
-- that is published with Advertising only, becomes Branding so it stays on the map.
update public.studios set primary_category = 'branding'
where slug = 'start-friday-asia' and primary_category = 'advertising';

update public.studios s set primary_category = (
  select sc.category_id from public.studio_categories sc
  join public.categories c on c.id = sc.category_id
  where sc.studio_id = s.id and sc.category_id <> 'advertising'
  order by c.sort limit 1
)
where s.primary_category = 'advertising';

-- The primary category is not repeated in studio_categories.
delete from public.studio_categories sc using public.studios s
where s.id = sc.studio_id and (sc.category_id = s.primary_category or sc.category_id = 'advertising');

delete from public.categories where id = 'advertising';
