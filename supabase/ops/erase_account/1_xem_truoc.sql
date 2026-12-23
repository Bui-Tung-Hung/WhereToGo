-- WhereToGo — xoá tài khoản theo yêu cầu, bước 1/2: xem trước (docs/SELFHOST.md mục 12.3)
-- CHỈ ĐỌC. Không đổi gì.
--
-- Sửa MỘT chỗ: thay THAY_BANG_EMAIL_HOAC_MA (giữ dấu nháy đơn) bằng email của người đó,
-- hoặc "Mã tài khoản" 8 ký tự mà họ thấy trong Cài đặt.
--
-- Mong đợi: đúng MỘT dòng. Ra 0 dòng hoặc nhiều hơn 1 dòng thì DỪNG, không chạy bước 2.
-- Cột vai_tro phải là user. manager hoặc admin thì hạ vai trò trong app trước.
-- Trước khi sang bước 2: gửi email xác nhận tới địa chỉ ở cột email.
with muc_tieu as (
  select trim(lower('THAY_BANG_EMAIL_HOAC_MA')) as gia_tri
)
select
  u.id,
  public.audit_user_label(u.id) as ten,
  u.email,
  coalesce((select ur.role from public.user_roles ur where ur.user_id = u.id), 'user') as vai_tro,
  (select count(*) from public.places p
   where p.user_id = u.id and p.review_status = 'approved') as quan_da_duyet_giu_lai,
  (select count(*) from public.places p
   where p.user_id = u.id and p.review_status <> 'approved') as quan_chua_duyet_xoa_han,
  (select count(*) from public.place_proposals pr where pr.created_by = u.id) as de_xuat,
  (select count(*) from public.place_user_state pus where pus.user_id = u.id) as danh_gia,
  (select count(*) from public.swipe_events se where se.user_id = u.id) as luot_vuot,
  (select count(*) from public.visits vi where vi.user_id = u.id) as lan_di,
  (select count(*) from storage.objects o
   where o.bucket_id = 'place-photos' and o.name like u.id::text || '/%') as file_anh
from auth.users u
cross join muc_tieu mt
where u.deleted_at is null
  and (lower(u.email) = mt.gia_tri or left(u.id::text, 8) = mt.gia_tri);
