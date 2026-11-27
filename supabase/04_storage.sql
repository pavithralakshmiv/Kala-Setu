-- =====================================================================
-- KalaSetu – 04_storage.sql
-- Buckets: avatars, product-images, post-images (public read) and verification-docs (private).
-- Convention: every object path starts with the uploader's user id:  <uid>/<filename>
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars',           'avatars',           true,  2097152, array['image/jpeg','image/png','image/webp']),
  ('product-images',    'product-images',    true,  5242880, array['image/jpeg','image/png','image/webp']),
  ('post-images',       'post-images',       true,  5242880, array['image/jpeg','image/png','image/webp']),
  ('verification-docs', 'verification-docs', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets: anyone can read; only the owner folder can be written.
create policy "public buckets: read" on storage.objects for select to anon, authenticated
  using (bucket_id in ('avatars', 'product-images', 'post-images'));

create policy "public buckets: upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'product-images', 'post-images') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "public buckets: update own files" on storage.objects for update to authenticated
  using (bucket_id in ('avatars', 'product-images', 'post-images') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "public buckets: delete own files" on storage.objects for delete to authenticated
  using (bucket_id in ('avatars', 'product-images', 'post-images') and (storage.foldername(name))[1] = auth.uid()::text);

-- Verification documents: private. Owner can upload/read their own; admins can read all.
create policy "verification-docs: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "verification-docs: read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'verification-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "verification-docs: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = auth.uid()::text);
