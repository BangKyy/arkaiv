-- 10 · "Kabar arkaiv": email updates about newly published studios and label changes.
-- Needs 02 (studios) and 04 (is_admin). Safe to run again.
--
-- Visitors subscribe from the site footer with subscribe(); every email carries a link to
-- /berhenti-langganan?token=... that calls unsubscribe(). Visitors cannot read either
-- table. Publishing a studio, or changing the label of a published one, adds a row to
-- studio_updates (trigger below); the send-digest Edge Function
-- (supabase/functions/send-digest) mails the unsent rows once a week and marks them sent.

create table if not exists public.subscribers (
  id               uuid primary key default gen_random_uuid(),
  email            text not null unique check (email = lower(email) and char_length(email) <= 254),
  token            uuid not null unique default gen_random_uuid(),  -- in the unsubscribe link
  created_at       timestamptz not null default now(),
  unsubscribed_at  timestamptz
);

create table if not exists public.studio_updates (
  id            bigint generated always as identity primary key,
  studio_id     uuid not null references public.studios (id) on delete cascade,
  kind          text not null check (kind in ('published', 'verification')),
  verification  text,                -- the label after the change
  created_at    timestamptz not null default now(),
  sent_at       timestamptz          -- null until a digest has gone out with it
);

create index if not exists studio_updates_unsent on public.studio_updates (created_at) where sent_at is null;

alter table public.subscribers enable row level security;
alter table public.studio_updates enable row level security;

drop policy if exists "admin read subscribers" on public.subscribers;
create policy "admin read subscribers" on public.subscribers
  for select to authenticated using (public.is_admin());

drop policy if exists "admin read studio_updates" on public.studio_updates;
create policy "admin read studio_updates" on public.studio_updates
  for select to authenticated using (public.is_admin());

-- Subscribing again after unsubscribing turns the subscription back on. The result is the
-- same whether or not the address was already on the list, so it reveals nothing.
create or replace function public.subscribe(p_email text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  addr text := lower(btrim(p_email));
begin
  if addr is null or char_length(addr) > 254 or addr !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Invalid email';
  end if;
  insert into public.subscribers (email) values (addr)
  on conflict (email) do update set unsubscribed_at = null
  where public.subscribers.unsubscribed_at is not null;
end $$;

-- Returns false when the link's token is unknown.
create or replace function public.unsubscribe(p_token uuid)
returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.subscribers set unsubscribed_at = coalesce(unsubscribed_at, now())
  where token = p_token;
  return found;
end $$;

-- Added later (2026-12-05): admins turn a subscription off for someone who asked by
-- email (the "Pelanggan" section of /admin). Coming back is the footer form, as for anyone.
create or replace function public.admin_unsubscribe(p_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only';
  end if;
  update public.subscribers set unsubscribed_at = coalesce(unsubscribed_at, now())
  where id = p_id;
  if not found then raise exception 'Subscriber not found'; end if;
end $$;

revoke execute on function public.subscribe(text) from public;
revoke execute on function public.unsubscribe(uuid) from public;
revoke execute on function public.admin_unsubscribe(uuid) from public, anon;
grant execute on function public.subscribe(text) to anon, authenticated;
grant execute on function public.unsubscribe(uuid) to anon, authenticated;
grant execute on function public.admin_unsubscribe(uuid) to authenticated;

-- Only what visitors can see is news: a studio going public, or the label of a public
-- studio changing. A studio published with a label gets one 'published' row.
create or replace function public.log_studio_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'published' then
    return new;
  end if;
  if tg_op = 'INSERT' or old.status <> 'published' then
    insert into public.studio_updates (studio_id, kind, verification)
    values (new.id, 'published', new.verification);
  elsif old.verification is distinct from new.verification then
    insert into public.studio_updates (studio_id, kind, verification)
    values (new.id, 'verification', new.verification);
  end if;
  return new;
end $$;

drop trigger if exists studios_log_update on public.studios;
create trigger studios_log_update after insert or update of status, verification on public.studios
  for each row execute function public.log_studio_update();
