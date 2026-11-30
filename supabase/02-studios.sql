-- 02 · Studios, their extra categories, and the updated_at stamp. Needs 01.
-- Safe to run again: `create table if not exists` skips existing tables, so columns
-- added after the first release are also listed under "Added later" below.

create table if not exists public.studios (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  code              text unique,           -- area code + running number, e.g. 'P-SUB-01' (book numbering)
  name              text not null,
  description       text not null check (char_length(description) <= 300),
  about             text,
  founded_year      smallint check (founded_year between 1900 and 2100),
  studio_type       text,                  -- e.g. 'Kantor Perusahaan', shown as "Jenis"
  primary_category  text not null references public.categories (id),
  specialties       text[] not null default '{}',
  address           text not null,
  area              text not null check (area in ('pusat', 'utara', 'timur', 'selatan', 'barat')),
  lat               double precision not null,
  lng               double precision not null,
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
  source            text not null,                 -- where the record came from (internal)
  last_verified     date,                          -- internal; shown on profiles
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint studios_has_public_link check (coalesce(website, '') <> '' or coalesce(instagram, '') <> '')
);

-- Added later (2026-11-30): approaches as a list of headline + text.
alter table public.studios add column if not exists approaches jsonb not null default '[]';

-- Additional categories (the primary one lives on studios.primary_category).
-- PRD section 11: one primary plus up to two others.
create table if not exists public.studio_categories (
  studio_id    uuid not null references public.studios (id) on delete cascade,
  category_id  text not null references public.categories (id),
  primary key (studio_id, category_id)
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists studios_touch on public.studios;
create trigger studios_touch before update on public.studios
  for each row execute function public.touch_updated_at();
