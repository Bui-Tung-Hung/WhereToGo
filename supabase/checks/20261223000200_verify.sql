-- WhereToGo — kiểm tra cho migration 20261223000200 (docs/PLAN-SELFHOST-2E.md mục 2.2)
-- CHỈ ĐỌC. Chạy trong SQL Editor nên KHÔNG dùng auth.uid() (sẽ là NULL).
-- Mỗi phần là MỘT câu select: bôi đen đúng một phần rồi bấm Run, gửi lại toàn bộ bảng kết quả.
-- Đăng ký đang mở nên số dòng nhật ký có thể tăng; số ghi ở đây đọc ngày 2026-12-24.


-- ===== PHẦN TRƯỚC: chạy NGAY TRƯỚC migration 20261223000200 =====
-- Cột: muc | so_luong.
with ham_noi_bo as (
  select pr.oid
  from pg_proc pr
  join pg_namespace n on n.oid = pr.pronamespace
  where n.nspname = 'public'
    and pr.proname in ('is_google_maps_url', 'assert_valid_place_payload', 'write_audit_log',
                       'erase_user_account')
),
nhac_ten as (
  select al.summary, public.audit_user_label(al.target_user_id) as ten
  from public.audit_log al
  where al.action in ('place_approve', 'place_reject', 'proposal_approve', 'proposal_reject',
                      'role_change', 'user_block', 'user_unblock')
)
select 'cot_target_name (mong đợi 0)'::text as muc, count(*)::bigint as so_luong
from pg_attribute a
where a.attrelid = 'public.audit_log'::regclass
  and a.attname = 'target_name'
  and not a.attisdropped
union all
select 'tong_ham (mong đợi 43)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
union all
select 'trigger_nhat_ky_dang_bat (mong đợi 3)', count(*)
from pg_trigger t
where t.tgrelid = 'public.audit_log'::regclass
  and not t.tgisinternal
  and t.tgenabled = 'O'
union all
select 'authenticated_quyen_nhat_ky (mong đợi 1)', count(*)
from (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
             ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as q(quyen)
where has_table_privilege('authenticated', 'public.audit_log', q.quyen)
union all
select 'web_goi_ham_noi_bo (mong đợi 0)', count(*)
from ham_noi_bo h
cross join (values ('anon'), ('authenticated')) as v(vai_tro)
where has_function_privilege(v.vai_tro, h.oid, 'EXECUTE')
union all
select 'nhat_ky (mong đợi 41 hoặc hơn)', count(*) from public.audit_log al
union all
select 'nhat_ky_nhac_ten (mong đợi 14 hoặc hơn)', count(*) from nhac_ten nt
union all
select 'nhat_ky_nhac_ten_lech (mong đợi 0)', count(*)
from nhac_ten nt
where position(' của ' || nt.ten in nt.summary) = 0
order by muc;


-- ===== PHẦN SAU: chạy SAU migration 20261223000200 =====
-- Cột: muc | so_luong. nhat_ky và nhat_ky_nhac_ten phải bằng hoặc hơn PHẦN TRƯỚC.
with ham_noi_bo as (
  select pr.oid
  from pg_proc pr
  join pg_namespace n on n.oid = pr.pronamespace
  where n.nspname = 'public'
    and pr.proname in ('is_google_maps_url', 'assert_valid_place_payload', 'write_audit_log',
                       'erase_user_account')
),
nhac_ten as (
  select al.target_name
  from public.audit_log al
  where al.action in ('place_approve', 'place_reject', 'proposal_approve', 'proposal_reject',
                      'role_change', 'user_block', 'user_unblock')
)
select 'cot_target_name (mong đợi 1)'::text as muc, count(*)::bigint as so_luong
from pg_attribute a
where a.attrelid = 'public.audit_log'::regclass
  and a.attname = 'target_name'
  and not a.attisdropped
union all
select 'tong_ham (mong đợi 43)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
union all
select 'trigger_nhat_ky_dang_bat (mong đợi 3)', count(*)
from pg_trigger t
where t.tgrelid = 'public.audit_log'::regclass
  and not t.tgisinternal
  and t.tgenabled = 'O'
union all
select 'authenticated_quyen_nhat_ky (mong đợi 1)', count(*)
from (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
             ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as q(quyen)
where has_table_privilege('authenticated', 'public.audit_log', q.quyen)
union all
select 'web_goi_ham_noi_bo (mong đợi 0)', count(*)
from ham_noi_bo h
cross join (values ('anon'), ('authenticated')) as v(vai_tro)
where has_function_privilege(v.vai_tro, h.oid, 'EXECUTE')
union all
select 'nhat_ky (mong đợi 41 hoặc hơn)', count(*) from public.audit_log al
union all
select 'nhat_ky_nhac_ten (mong đợi 14 hoặc hơn)', count(*) from nhac_ten nt
union all
select 'nhat_ky_nhac_ten_lech (mong đợi 0)', count(*) from nhac_ten nt where nt.target_name is null
union all
select 'quan_sai_link (mong đợi 0)', count(*)
from public.places p
where p.google_maps_url is not null
  and not public.is_google_maps_url(p.google_maps_url)
union all
select 'de_xuat_cho_sai_link (mong đợi 0)', count(*)
from public.place_proposals pr
where pr.status = 'pending'
  and pr.payload->>'google_maps_url' is not null
  and not public.is_google_maps_url(pr.payload->>'google_maps_url')
order by muc;
