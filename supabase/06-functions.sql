-- 06 · Admin writes: the dashboard (/admin) only changes studios through these two
-- functions. Needs 01-04. Both run as the caller, so RLS applies on top of the
-- is_admin() check. Safe to run again (create or replace).

-- Creates (p_id null) or updates one studio and its categories in one transaction.
-- p_studio holds the editable columns; p_categories lists all categories, primary
-- first (the primary one is skipped in studio_categories). Other columns are left alone,
-- and so are the studio page fields (about, team, ...) whose keys p_studio leaves out.
create or replace function public.save_studio(
  p_id         uuid,
  p_studio     jsonb,
  p_categories text[],
  p_source     text default 'Admin'
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  target uuid := p_id;
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;

  if target is null then
    insert into public.studios (slug, name, description, primary_category, address, area, lat, lng,
                                website, instagram, status, source, last_verified)
    values (p_studio->>'slug', p_studio->>'name', p_studio->>'description', p_studio->>'primary_category',
            p_studio->>'address', p_studio->>'area', (p_studio->>'lat')::double precision,
            (p_studio->>'lng')::double precision, nullif(p_studio->>'website', ''),
            nullif(p_studio->>'instagram', ''), coalesce(p_studio->>'status', 'draft'),
            p_source, current_date)
    returning id into target;
  else
    update public.studios set
      name             = p_studio->>'name',
      description      = p_studio->>'description',
      primary_category = p_studio->>'primary_category',
      address          = p_studio->>'address',
      area             = p_studio->>'area',
      lat              = (p_studio->>'lat')::double precision,
      lng              = (p_studio->>'lng')::double precision,
      website          = nullif(p_studio->>'website', ''),
      instagram        = nullif(p_studio->>'instagram', ''),
      status           = coalesce(p_studio->>'status', status),
      last_verified    = current_date
    where id = target;
    if not found then raise exception 'Studio not found'; end if;
  end if;

  -- Studio page fields (Figma "Pages/Detailed Studio"): empty text is stored as null,
  -- lists that are not JSON arrays as empty ones.
  update public.studios s set
    verification     = case when p_studio ? 'verification'
                            then coalesce(nullif(p_studio->>'verification', ''), s.verification) else s.verification end,
    about            = case when p_studio ? 'about' then nullif(btrim(p_studio->>'about'), '') else s.about end,
    founded_year     = case when p_studio ? 'founded_year'
                            then nullif(p_studio->>'founded_year', '')::smallint else s.founded_year end,
    studio_type      = case when p_studio ? 'studio_type'
                            then nullif(btrim(p_studio->>'studio_type'), '') else s.studio_type end,
    specialties      = case when p_studio ? 'specialties'
                            then array(select jsonb_array_elements_text(
                                   case when jsonb_typeof(p_studio->'specialties') = 'array'
                                        then p_studio->'specialties' else '[]'::jsonb end))
                            else s.specialties end,
    approaches       = case when p_studio ? 'approaches' then
                         case when jsonb_typeof(p_studio->'approaches') = 'array' then p_studio->'approaches' else '[]' end
                       else s.approaches end,
    approach         = case when p_studio ? 'approach' then nullif(btrim(p_studio->>'approach'), '') else s.approach end,
    process          = case when p_studio ? 'process' then
                         case when jsonb_typeof(p_studio->'process') = 'array' then p_studio->'process' else '[]' end
                       else s.process end,
    people           = case when p_studio ? 'people' then
                         case when jsonb_typeof(p_studio->'people') = 'array' then p_studio->'people' else '[]' end
                       else s.people end,
    projects         = case when p_studio ? 'projects' then
                         case when jsonb_typeof(p_studio->'projects') = 'array' then p_studio->'projects' else '[]' end
                       else s.projects end,
    photos           = case when p_studio ? 'photos' then
                         case when jsonb_typeof(p_studio->'photos') = 'array' then p_studio->'photos' else '[]' end
                       else s.photos end,
    contact_email    = case when p_studio ? 'contact_email'
                            then nullif(btrim(p_studio->>'contact_email'), '') else s.contact_email end,
    contact_phone    = case when p_studio ? 'contact_phone'
                            then nullif(btrim(p_studio->>'contact_phone'), '') else s.contact_phone end,
    contact_whatsapp = case when p_studio ? 'contact_whatsapp'
                            then nullif(btrim(p_studio->>'contact_whatsapp'), '') else s.contact_whatsapp end,
    opening_hours    = case when p_studio ? 'opening_hours'
                            then nullif(btrim(p_studio->>'opening_hours'), '') else s.opening_hours end,
    logo_url         = case when p_studio ? 'logo_url'
                            then nullif(btrim(p_studio->>'logo_url'), '') else s.logo_url end,
    cover_url        = case when p_studio ? 'cover_url'
                            then nullif(btrim(p_studio->>'cover_url'), '') else s.cover_url end
  where s.id = target;

  if p_categories is not null then
    delete from public.studio_categories where studio_id = target;
    insert into public.studio_categories (studio_id, category_id)
      select target, c from unnest(p_categories) as c
      where c is distinct from p_studio->>'primary_category'
      on conflict do nothing;
  end if;

  return target;
end $$;

revoke execute on function public.save_studio(uuid, jsonb, text[], text) from anon, public;
grant execute on function public.save_studio(uuid, jsonb, text[], text) to authenticated;

-- The only way a submission changes the directory. One transaction: apply the change,
-- then mark the submission reviewed.
--   new:        p_studio holds the full record (admin fills slug, coordinates, ...)
--   correction: p_studio_id + p_studio; the editable columns are overwritten
--   removal:    p_studio_id; p_studio->>'removal' is 'unpublish' (default, back to draft) or 'delete'
--   report:     p_studio_id; p_studio->>'verification' (e.g. 'danger') relabels the studio,
--               otherwise approving only records that the report was followed up
create or replace function public.review_submission(
  p_id         uuid,
  p_decision   text,
  p_note       text   default null,
  p_studio_id  uuid   default null,
  p_studio     jsonb  default null,
  p_categories text[] default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  sub    public.submissions;
  target uuid := p_studio_id;
  linked uuid;
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Unknown decision: %', p_decision;
  end if;

  select * into sub from public.submissions where id = p_id for update;
  if not found then raise exception 'Submission not found'; end if;
  if sub.status <> 'pending' then raise exception 'Submission was already reviewed'; end if;

  if p_decision = 'approved' then
    if sub.kind = 'new' then
      target := public.save_studio(null, jsonb_build_object('status', 'published') || p_studio,
                                   p_categories, 'Formulir pendaftaran');
    elsif target is null then
      raise exception 'Choose the studio this request is about';
    elsif sub.kind = 'correction' then
      perform public.save_studio(target, p_studio, p_categories);
    elsif sub.kind = 'report' then
      if coalesce(p_studio->>'verification', '') <> '' then
        update public.studios set verification = p_studio->>'verification' where id = target;
      else
        perform 1 from public.studios where id = target;
      end if;
      if not found then raise exception 'Studio not found'; end if;
    elsif coalesce(p_studio->>'removal', 'unpublish') = 'delete' then
      delete from public.studios where id = target;
      if not found then raise exception 'Studio not found'; end if;
    else
      update public.studios set status = 'draft' where id = target;
      if not found then raise exception 'Studio not found'; end if;
    end if;

    linked := case when sub.kind = 'removal' and p_studio->>'removal' = 'delete' then null else target end;
  end if;

  update public.submissions set
    status      = p_decision,
    studio_id   = linked,
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    review_note = nullif(btrim(p_note), '')
  where id = p_id;

  return linked;
end $$;

revoke execute on function public.review_submission(uuid, text, text, uuid, jsonb, text[]) from anon, public;
grant execute on function public.review_submission(uuid, text, text, uuid, jsonb, text[]) to authenticated;
