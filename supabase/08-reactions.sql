-- 08 · Likes and dislikes on studio pages. Needs 02 (studios with like_count /
-- dislike_count) and 04 (is_admin). Safe to run again.
--
-- Visitors have no account, so each browser keeps a random visitor id and counts once
-- per studio: liking again takes the like back, disliking switches it. Visitors cannot
-- read or write the table directly, only through react_to_studio(), which also keeps
-- the counts on the studio row (what the pages show) in step.

create table if not exists public.studio_reactions (
  studio_id  uuid not null references public.studios (id) on delete cascade,
  visitor_id uuid not null,
  reaction   text not null check (reaction in ('like', 'dislike')),
  created_at timestamptz not null default now(),
  primary key (studio_id, visitor_id)
);

alter table public.studio_reactions enable row level security;

drop policy if exists "admin read studio_reactions" on public.studio_reactions;
create policy "admin read studio_reactions" on public.studio_reactions
  for select to authenticated using (public.is_admin());

-- p_reaction: 'like', 'dislike', or null to take this visitor's reaction back.
-- Published studios only. Returns the studio's new counts.
create or replace function public.react_to_studio(p_slug text, p_visitor uuid, p_reaction text default null)
returns table (likes integer, dislikes integer)
language plpgsql security definer set search_path = '' as $$
declare
  target uuid;
begin
  if p_visitor is null then
    raise exception 'Missing visitor';
  end if;
  if p_reaction is not null and p_reaction not in ('like', 'dislike') then
    raise exception 'Unknown reaction: %', p_reaction;
  end if;

  select id into target from public.studios where slug = p_slug and status = 'published';
  if not found then raise exception 'Studio not found'; end if;

  if p_reaction is null then
    delete from public.studio_reactions where studio_id = target and visitor_id = p_visitor;
  else
    insert into public.studio_reactions (studio_id, visitor_id, reaction)
    values (target, p_visitor, p_reaction)
    on conflict (studio_id, visitor_id) do update set reaction = excluded.reaction, created_at = now();
  end if;

  update public.studios s set
    like_count    = (select count(*) from public.studio_reactions r where r.studio_id = target and r.reaction = 'like'),
    dislike_count = (select count(*) from public.studio_reactions r where r.studio_id = target and r.reaction = 'dislike')
  where s.id = target
  returning s.like_count, s.dislike_count into likes, dislikes;
  return next;
end $$;

revoke execute on function public.react_to_studio(text, uuid, text) from public;
grant execute on function public.react_to_studio(text, uuid, text) to anon, authenticated;
