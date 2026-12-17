-- WhereToGo — bỏ quyền ghi thẳng vào quán: mọi thay đổi phần chung đi qua hàm (P2)
-- Đợt 2b tự host (docs/PLAN-SELFHOST-2B.md mục 2.3).
-- CHỈ chạy sau GATE C, khi iPhone đã lên web 0.5.0 (web 0.4.0 còn ghi thẳng vào các bảng này).
-- Chạy lại vẫn an toàn.

begin;

-- 1. Policy ghi thẳng không còn dùng
drop policy if exists places_insert on public.places;
drop policy if exists places_update on public.places;
drop policy if exists places_delete on public.places;
drop policy if exists place_categories_insert on public.place_categories;
drop policy if exists place_categories_delete on public.place_categories;
drop policy if exists place_tags_insert on public.place_tags;
drop policy if exists place_tags_delete on public.place_tags;
drop policy if exists photos_insert on public.photos;
drop policy if exists photos_update on public.photos;
drop policy if exists photos_delete on public.photos;

-- 2. Bỏ quyền ghi; lệnh này cũng gỡ quyền theo cột trên places mà đợt 2a đã cấp
revoke insert, update, delete
  on public.places, public.place_categories, public.place_tags, public.photos
  from authenticated;

commit;
