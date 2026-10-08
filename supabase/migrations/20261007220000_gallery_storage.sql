-- Tasks 5.23 (#98) and 6.1: the photos of "حالاتنا" (D-19) live in the public Storage bucket "gallery".
-- The dashboard shrinks each photo to WebP in the browser (6.2) and uploads it with the doctor's own session,
-- so the database decides who may upload: `settings` only. Anyone can see a published photo (the bucket is public),
-- but only cases with consent are ever linked from the site (gallery_items.consent_confirmed).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery', 'gallery', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- Upload and remove: `settings` only, and only in this bucket. No update: a changed photo is a new file.
create policy "settings uploads case photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery' and public.has_permission('settings'));
create policy "settings removes case photos" on storage.objects for delete to authenticated
  using (bucket_id = 'gallery' and public.has_permission('settings'));
-- The dashboard lists and removes its own files through the API, which reads the rows first.
create policy "settings reads case photos" on storage.objects for select to authenticated
  using (bucket_id = 'gallery' and public.has_permission('settings'));
