-- WhereToGo — liệt kê file ảnh mồ côi của user đang đăng nhập để web xoá qua Storage API
-- Sau REVIEW đợt 1 tự host (docs/PLAN-SELFHOST-1.md, sửa đổi P33, mục 13).
-- File mồ côi: file trong bucket place-photos, nằm trong thư mục của user đang đăng nhập, không có
-- dòng photos nào có storage_path trùng tên file, tạo cách đây hơn 1 giờ. File kiểu này có khi
-- iPhone không nhận được câu trả lời của lần tải ảnh lên (P32): file đã lên nhưng app không lưu dòng ảnh.
-- Hàm chỉ liệt kê; web xoá bằng Storage API. KHÔNG xoá thẳng trong bảng storage.objects vì như vậy
-- file trên đĩa vẫn còn.
-- Mọi cột của storage.objects ghi kèm bí danh o. (tránh lỗi tên cột mơ hồ như P30).
-- Chạy SAU supabase/migrations/20261209000100_fix_place_photos_insert_policy.sql. Chạy lại vẫn an toàn.

begin;

-- Chạy bằng quyền của chính user (security invoker): RLS của storage.objects và photos vẫn áp dụng.
-- Ngưỡng 1 giờ để không xoá nhầm file đang tải dở; tối đa 100 file mỗi lần, cũ nhất trước.
create or replace function public.list_orphan_photo_paths()
returns text[]
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(array_agg(orphan.name order by orphan.created_at), '{}')
  from (
    select o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'place-photos'
      and (storage.foldername(o.name))[1] = (select auth.uid())::text
      and o.created_at < now() - interval '1 hour'
      and not exists (select 1 from public.photos ph where ph.storage_path = o.name)
    order by o.created_at
    limit 100
  ) as orphan;
$$;

revoke execute on function public.list_orphan_photo_paths() from public, anon;
grant execute on function public.list_orphan_photo_paths() to authenticated;

commit;
