-- 03 · Submissions: the insert-only review queue (FR-13). Needs 02.
-- Safe to run again.

create table if not exists public.submissions (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('new', 'correction', 'removal')),
  studio_slug text,                        -- set for corrections and removals
  payload     jsonb not null check (pg_column_size(payload) < 16000),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz not null default now(),
  -- Filled in by review_submission() (06-functions.sql); visitors may not set them.
  studio_id   uuid references public.studios (id) on delete set null,  -- studio the approval touched
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  review_note text
);

create index if not exists submissions_status_created_idx on public.submissions (status, created_at desc);
