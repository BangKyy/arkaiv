# Supabase SQL

The Arkaiv database, one file per category. Nothing here runs by itself: open a file,
copy all of it, paste it into the Supabase **SQL editor** and click **Run**.

Every file is safe to run again. Tables and indexes are only created when missing,
functions are replaced, policies are dropped and created afresh, and the seed rows and
storage bucket are upserted. When unsure, run the file again.

| # | File | What it sets up | Needs |
|---|------|-----------------|-------|
| 1 | `01-categories.sql` | `categories` table and the five categories | — |
| 2 | `02-studios.sql` | `studios` table, `studio_categories`, the `updated_at` trigger | 1 |
| 3 | `03-submissions.sql` | `submissions` table (the review queue) | 2 |
| 4 | `04-admins.sql` | `admins` table and `is_admin()` | — |
| 5 | `05-policies.sql` | Row level security: what visitors and admins may read and write | 1–4 |
| 6 | `06-functions.sql` | `save_studio()` and `review_submission()`, used by `/admin` | 1–4 |
| 7 | `07-storage.sql` | `studio-media` bucket for uploaded images, and its policies | 4 |
| 8 | `08-reactions.sql` | Likes and dislikes on studio pages: `studio_reactions` and `react_to_studio()` | 2, 4 |
| 9 | `09-views.sql` | Profile visits ("Kunjungan profil"): `studio_views` and `record_profile_view()` | 2, 4 |
| 10 | `10-newsletter.sql` | "Kabar arkaiv": `subscribers`, `subscribe()` / `unsubscribe()`, and `studio_updates`, filled when a studio is published or its label changes | 2, 4 |

## New project

Run the ten files in order, 01 to 10. Then make yourself an admin (below).

## Weekly email ("Kabar arkaiv")

Subscribing from the footer works as soon as `10-newsletter.sql` has run, and new
studios and label changes are collected in `studio_updates` from then on. Sending them
is a separate step, because Resend only delivers from a domain you own:

1. **Domain.** In Resend, add the domain (for example `arkaiv.id`) and paste the DNS
   records it shows at the domain's registrar. Wait until Resend says *Verified*.
2. **API key.** In Resend, create an API key with *Sending access* for that domain.
3. **Function.** Deploy `functions/send-digest` and give it its secrets:

   ```sh
   supabase functions deploy send-digest --no-verify-jwt --project-ref lydmgffjvpqvuumiuzym
   supabase secrets set --project-ref lydmgffjvpqvuumiuzym \
     RESEND_API_KEY=re_... \
     DIGEST_FROM="arkaiv <kabar@arkaiv.id>" \
     SITE_URL=https://arkaiv-directory.vercel.app \
     DIGEST_SECRET=<a long random string>
   ```

4. **Schedule.** Run this in the SQL editor with the same `DIGEST_SECRET`. It sends
   every Monday at 09:00 WIB (02:00 UTC); a week with no news sends nothing.

   ```sql
   create extension if not exists pg_cron;
   create extension if not exists pg_net;
   select vault.create_secret('<the same DIGEST_SECRET>', 'digest_secret');
   select cron.schedule('kabar-arkaiv-weekly', '0 2 * * 1', $$
     select net.http_post(
       url := 'https://lydmgffjvpqvuumiuzym.supabase.co/functions/v1/send-digest',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'x-digest-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'digest_secret')
       ),
       body := '{}'::jsonb
     )
   $$);
   ```

The first email carries everything collected since `10-newsletter.sql` ran. To start
afresh instead, run `update public.studio_updates set sent_at = now() where sent_at is null;`
before step 4. `/admin` shows the subscriber count and the updates waiting to be sent.

## Make someone an admin

The person signs in to `/admin` once (so they exist in Supabase Auth), then run this
with their email:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'name@example.com'
on conflict do nothing;
```

## Import studios from Notion

Export the Notion table as CSV with the columns to import visible, then:

```sh
node scripts/import-studios-csv.mjs "<export>.csv" > import.sql
```

Run `import.sql` in the SQL editor (after `02-studios.sql`). Every studio comes in as a
draft; complete and publish them in `/admin`. The file holds contact details, so do not
commit it. Running it again skips studios that already exist.

## Updates

When the app needs a database change, the file it belongs in is updated here and the
change is listed below. Re-run just that file. Newest first.

| Date | File to re-run | Change | Live project |
|------|----------------|--------|--------------|
| 2026-12-13 | `01-categories.sql` | icons swapped again: Branding shows the tag, Editorial the open book, Illustration the brush | applied |
| 2026-12-05 | `10-newsletter.sql` | `admin_unsubscribe()`: admins turn a subscription off from the "Pelanggan" section of `/admin` | applied |
| 2026-12-05 | `10-newsletter.sql` | new file: "Kabar arkaiv" subscribers and the studio updates for the weekly email (run after 02 and 04) | applied |
| 2026-12-04 | `02-studios.sql` | `view_count` (profile visits); visits no longer change `updated_at` | applied |
| 2026-12-04 | `09-views.sql` | new file: profile visits, counted once a day per browser (run after 02) | applied |
| 2026-12-03 | `01-categories.sql` | icons swapped: Branding shows the illustration icon, Editorial the branding icon, Illustration the editorial icon | applied |
| 2026-12-03 | `02-studios.sql` | Advertising category removed; its studios move to their next category (Start Friday Asia to Branding) | applied |
| 2026-12-02 | `02-studios.sql` | only the name is required: description, address and website / Instagram are optional; publishing needs wilayah, coordinates and category | applied |
| 2026-12-02 | `02-studios.sql` | drafts may lack description, address, wilayah, coordinates and category (`studios_publishable` requires them to publish); needed before importing the Notion list | applied |
| 2026-12-02 | `02-studios.sql` | `verification` label, `like_count` / `dislike_count`; likes no longer change `updated_at` | applied |
| 2026-12-02 | `03-submissions.sql` | submissions may be `report` (Laporkan button on studio pages) | applied |
| 2026-12-02 | `06-functions.sql` | `save_studio()` saves the label; `review_submission()` handles reports | applied |
| 2026-12-02 | `08-reactions.sql` | new file: likes and dislikes (run after 02) | applied |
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
