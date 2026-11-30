-- 04 · Admins: which Supabase Auth users may edit, and the is_admin() check that the
-- policies (05), functions (06) and storage (07) use. Safe to run again.

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- Policies call is_admin() for signed-in users only; visitors never need it.
revoke execute on function public.is_admin() from anon, public;
