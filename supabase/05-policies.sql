-- 05 · Row level security: what visitors and admins may read and write. Needs 01-04.
-- The browser only ever uses the publishable key; these policies are what keep it safe.
-- Safe to run again: each policy is dropped and created afresh.

alter table public.categories        enable row level security;
alter table public.studios           enable row level security;
alter table public.studio_categories enable row level security;
alter table public.submissions       enable row level security;
alter table public.admins            enable row level security;

-- Public: read categories and published studios only.
drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories
  for select to anon, authenticated using (true);

drop policy if exists "public read published studios" on public.studios;
create policy "public read published studios" on public.studios
  for select to anon, authenticated using (status = 'published');

drop policy if exists "public read categories of published studios" on public.studio_categories;
create policy "public read categories of published studios" on public.studio_categories
  for select to anon, authenticated
  using (exists (select 1 from public.studios s where s.id = studio_id and s.status = 'published'));

-- Public: submit only, always as pending; never read back.
-- Add a bot check (e.g. an Edge Function verifying a captcha) before opening this up.
drop policy if exists "public insert pending submissions" on public.submissions;
create policy "public insert pending submissions" on public.submissions
  for insert to anon, authenticated
  with check (status = 'pending' and studio_id is null and reviewed_at is null
              and reviewed_by is null and review_note is null);

-- Admins: full access.
drop policy if exists "admin all categories" on public.categories;
create policy "admin all categories" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all studios" on public.studios;
create policy "admin all studios" on public.studios
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all studio_categories" on public.studio_categories;
create policy "admin all studio_categories" on public.studio_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin all submissions" on public.submissions;
create policy "admin all submissions" on public.submissions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin read admins" on public.admins;
create policy "admin read admins" on public.admins
  for select to authenticated using (public.is_admin());
