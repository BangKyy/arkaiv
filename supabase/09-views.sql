-- 09 · Profile visits ("Kunjungan profil" on studio pages). Needs 02 (studios with
-- view_count) and 04 (is_admin). Safe to run again.
--
-- A visit counts once per browser per studio per day (Jakarta time), using the same
-- random visitor id as the likes, so refreshing a page does not add to it. Visitors
-- cannot read or write the table directly, only through record_profile_view(), which
-- also keeps the count on the studio row (what the pages show) in step. Only today's
-- rows are needed to spot a repeat visit, so older ones are cleared as new ones arrive.

create table if not exists public.studio_views (
  studio_id  uuid not null references public.studios (id) on delete cascade,
  visitor_id uuid not null,
  day        date not null,
  primary key (studio_id, visitor_id, day)
);

create index if not exists studio_views_day on public.studio_views (day);

alter table public.studio_views enable row level security;

drop policy if exists "admin read studio_views" on public.studio_views;
create policy "admin read studio_views" on public.studio_views
  for select to authenticated using (public.is_admin());

-- Published studios only. Returns the studio's visit count.
create or replace function public.record_profile_view(p_slug text, p_visitor uuid)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
  total  integer;
  added  integer;
  today  date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if p_visitor is null then
    raise exception 'Missing visitor';
  end if;

  select id, view_count into target, total from public.studios where slug = p_slug and status = 'published';
  if not found then raise exception 'Studio not found'; end if;

  insert into public.studio_views (studio_id, visitor_id, day)
  values (target, p_visitor, today)
  on conflict do nothing;
  get diagnostics added = row_count;

  if added > 0 then
    update public.studios set view_count = view_count + 1 where id = target
    returning view_count into total;
    delete from public.studio_views where day < today;
  end if;
  return total;
end $$;

revoke execute on function public.record_profile_view(text, uuid) from public;
grant execute on function public.record_profile_view(text, uuid) to anon, authenticated;
