-- 07 · Storage: logo, header, team, project and documentation images (registration
-- form, admin). Needs 04. Safe to run again.
-- Public bucket: studio pages show the images by URL. Visitors may only add new files
-- under submissions/ (no listing, overwriting or deleting); admins manage everything.
-- The form compresses images to WebP before upload; 1 MB is the hard cap.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-media', 'studio-media', true, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public upload submission media" on storage.objects;
create policy "public upload submission media" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'studio-media' and (storage.foldername(name))[1] = 'submissions');

drop policy if exists "admins manage studio media" on storage.objects;
create policy "admins manage studio media" on storage.objects
  for all to authenticated
  using (bucket_id = 'studio-media' and public.is_admin())
  with check (bucket_id = 'studio-media' and public.is_admin());
