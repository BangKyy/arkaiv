# Supabase SQL

The Arkaiv database, one file per category. Nothing here runs by itself: open a file,
copy all of it, paste it into the Supabase **SQL editor** and click **Run**.

Every file is safe to run again. Tables and indexes are only created when missing,
functions are replaced, policies are dropped and created afresh, and the seed rows and
storage bucket are upserted. When unsure, run the file again.

| # | File | What it sets up | Needs |
|---|------|-----------------|-------|
| 1 | `01-categories.sql` | `categories` table and the six categories | — |
| 2 | `02-studios.sql` | `studios` table, `studio_categories`, the `updated_at` trigger | 1 |
| 3 | `03-submissions.sql` | `submissions` table (the review queue) | 2 |
| 4 | `04-admins.sql` | `admins` table and `is_admin()` | — |
| 5 | `05-policies.sql` | Row level security: what visitors and admins may read and write | 1–4 |
| 6 | `06-functions.sql` | `save_studio()` and `review_submission()`, used by `/admin` | 1–4 |
| 7 | `07-storage.sql` | `studio-media` bucket for uploaded images, and its policies | 4 |

## New project

Run the seven files in order, 01 to 07. Then make yourself an admin (below).

## Make someone an admin

The person signs in to `/admin` once (so they exist in Supabase Auth), then run this
with their email:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'name@example.com'
on conflict do nothing;
```

## Updates

When the app needs a database change, the file it belongs in is updated here and the
change is listed below. Re-run just that file. Newest first.

| Date | File to re-run | Change | Live project |
|------|----------------|--------|--------------|
| 2026-11-30 | `02-studios.sql` | `approaches` column (Pendekatan & Proses as headline + text) | applied |
| 2026-11-30 | `06-functions.sql` | `save_studio()` saves `approaches` and documentation `photos` | applied |

"Live project" is the Supabase project in `.env` (`VITE_SUPABASE_URL`).

### Adding a change (for whoever edits these files)

- Put it in the file for its category, written so the file can run again:
  `create ... if not exists`, `create or replace function`,
  `drop policy if exists` before `create policy`.
- A new column on an existing table goes in the table's `create table` and also as
  `alter table ... add column if not exists` under "Added later", since
  `create table if not exists` skips tables that are already there.
- Changing a function's parameters needs `drop function` with the old signature first;
  `create or replace` cannot change them.
- Add a row to the Updates table.
