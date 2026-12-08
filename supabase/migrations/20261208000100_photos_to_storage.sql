-- WhereToGo — ảnh chuyển từ Google Drive sang Supabase Storage (bản tự host)
-- Đợt 1 tự host (docs/PLAN-SELFHOST-1.md mục 3.1).
-- Chạy đúng MỘT lần trong SQL Editor, SAU "PHẦN TRƯỚC" của supabase/checks/20261208000100_verify.sql.
-- Sau file này cột photos.drive_file_id và bảng google_credentials mất hẳn: phải lưu bảng ánh xạ
-- ảnh ở PHẦN TRƯỚC trước khi chạy.

begin;

-- A. Bucket ảnh riêng tư (P5): tối đa 25 MB/file; PNG/WebP chỉ để chứa ảnh cũ chuyển từ Drive
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'place-photos',
  'place-photos',
  false,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp']
);

-- B. photos.storage_path = <user_id>/<place_id>/<photo_id>.<đuôi> (P6)
alter table public.photos add column storage_path text;

update public.photos
set storage_path = user_id::text || '/' || place_id::text || '/' || id::text || '.' ||
  case mime_type when 'image/png' then 'png' when 'image/webp' then 'webp' else 'jpg' end;

alter table public.photos alter column storage_path set not null;

alter table public.photos
  add constraint photos_storage_path_key unique (storage_path);

-- Dòng ảnh không thể trỏ tới file của người khác hay của quán khác.
alter table public.photos
  add constraint photos_storage_path_format check (
    storage_path ~ ('^' || user_id::text || '/' || place_id::text || '/' || id::text || '\.(jpg|png|webp)$')
  );

alter table public.photos drop column drive_file_id;

drop table public.google_credentials;

-- C. Quyền trên storage.objects: mỗi user chỉ thấy, thêm, xoá file trong thư mục <user_id>/ của mình
create policy place_photos_select_own on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'place-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy place_photos_insert_own on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'place-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.places p
      where p.id::text = (storage.foldername(name))[2]
        and p.user_id = (select auth.uid())
    )
  );

create policy place_photos_delete_own on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'place-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
