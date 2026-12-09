-- WhereToGo — sửa policy tải ảnh lên Storage (place_photos_insert_own)
-- Đợt 1 tự host (docs/PLAN-SELFHOST-1.md, sửa đổi P30).
-- Lỗi: trong câu `exists (select 1 from public.places p ...)`, chữ `name` không ghi rõ bảng nên
-- Postgres hiểu là `places.name` (tên quán) thay vì `storage.objects.name` (đường dẫn file):
-- câu kiểm luôn sai, mọi lần tải ảnh đều bị chặn. Sửa: ghi rõ `objects.name` ở cả 2 chỗ.
-- Chạy SAU supabase/migrations/20261208000100_photos_to_storage.sql. Chạy lại vẫn an toàn.

begin;

alter policy place_photos_insert_own on storage.objects
  with check (
    bucket_id = 'place-photos'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.places p
      where p.id::text = (storage.foldername(objects.name))[2]
        and p.user_id = (select auth.uid())
    )
  );

commit;
