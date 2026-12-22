-- WhereToGo — kiểm tra cho migration 20261221000100 (docs/PLAN-SELFHOST-2C.md mục 2.2)
-- CHỈ ĐỌC. Chạy trong SQL Editor nên KHÔNG dùng auth.uid() (sẽ là NULL).
-- Mỗi phần là MỘT câu select: bôi đen đúng một phần rồi bấm Run, gửi lại toàn bộ bảng kết quả.


-- ===== PHẦN TRƯỚC: chạy NGAY TRƯỚC migration 20261221000100 =====
-- Cột: muc | so_luong. Số dữ liệu đọc ngày 2026-12-21; nếu đã dùng app sau ngày này thì có thể khác.
select 'ham_moi (mong đợi 0)'::text as muc, count(*) as so_luong
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.proname in ('list_user_labels', 'list_users')
union all
select 'quan (mong đợi 9)', count(*) from public.places p
union all
select 'quan_da_xoa (mong đợi 2)', count(*) from public.places p where p.deleted_at is not null
union all
select 'phien_ban (mong đợi 12)', count(*) from public.place_versions v
union all
select 'de_xuat (mong đợi 0)', count(*) from public.place_proposals pr
union all
select 'nhat_ky (mong đợi 14)', count(*) from public.audit_log al
union all
select 'nguoi_dung (mong đợi 4)', count(*)
from auth.users u
where u.deleted_at is null
  and u.is_anonymous is not true
union all
select 'vai_tro (mong đợi 1)', count(*) from public.user_roles ur
order by muc;


-- ===== PHẦN SAU: chạy SAU migration 20261221000100 =====
-- Cột: muc | so_luong. 7 mục dữ liệu phải bằng PHẦN TRƯỚC.
select 'ham_moi (mong đợi 2)'::text as muc, count(*) as so_luong
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.proname in ('list_user_labels', 'list_users')
union all
select 'ham_moi_definer (mong đợi 2)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.proname in ('list_user_labels', 'list_users')
  and pr.prosecdef
union all
select 'authenticated_goi_duoc (mong đợi 2)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.proname in ('list_user_labels', 'list_users')
  and has_function_privilege('authenticated', pr.oid, 'EXECUTE')
union all
select 'anon_goi_duoc (mong đợi 0)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.proname in ('list_user_labels', 'list_users')
  and has_function_privilege('anon', pr.oid, 'EXECUTE')
union all
select 'public_goi_duoc (mong đợi 0)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.proname in ('list_user_labels', 'list_users')
  and exists (
    select 1
    from aclexplode(coalesce(pr.proacl, acldefault('f', pr.proowner))) as acl
    where acl.grantee = 0
      and acl.privilege_type = 'EXECUTE')
union all
select 'quan (mong đợi 9)', count(*) from public.places p
union all
select 'quan_da_xoa (mong đợi 2)', count(*) from public.places p where p.deleted_at is not null
union all
select 'phien_ban (mong đợi 12)', count(*) from public.place_versions v
union all
select 'de_xuat (mong đợi 0)', count(*) from public.place_proposals pr
union all
select 'nhat_ky (mong đợi 14)', count(*) from public.audit_log al
union all
select 'nguoi_dung (mong đợi 4)', count(*)
from auth.users u
where u.deleted_at is null
  and u.is_anonymous is not true
union all
select 'vai_tro (mong đợi 1)', count(*) from public.user_roles ur
order by muc;
