-- WhereToGo — kiểm tra cho migration 20261223000100 (docs/PLAN-SELFHOST-2D.md mục 2.2)
-- CHỈ ĐỌC. Chạy trong SQL Editor nên KHÔNG dùng auth.uid() (sẽ là NULL).
-- Mỗi phần là MỘT câu select: bôi đen đúng một phần rồi bấm Run, gửi lại toàn bộ bảng kết quả.
-- PHẦN SAU cũng là phần phải chạy lại sau mỗi lần khôi phục từ bản sao lưu (docs/SELFHOST.md mục 12.4);
-- khi đó chỉ cần đối chiếu các mục về quyền, hàm, policy, không đối chiếu số dòng dữ liệu.


-- ===== PHẦN TRƯỚC: chạy NGAY TRƯỚC migration 20261223000100 =====
-- Cột: muc | so_luong. Số dữ liệu đọc ngày 2026-12-23; nếu đã dùng app sau ngày này thì có thể khác.
with bang as (
  select c.oid, c.relrowsecurity
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
),
quyen_bang as (
  select v.vai_tro, q.quyen
  from bang b
  cross join (values ('anon'), ('authenticated')) as v(vai_tro)
  cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
                     ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as q(quyen)
  where has_table_privilege(v.vai_tro, b.oid, q.quyen)
),
ham as (
  select pr.oid
  from pg_proc pr
  join pg_namespace n on n.oid = pr.pronamespace
  where n.nspname = 'public'
)
select 'anon_quyen_bang (mong đợi 56)'::text as muc, count(*)::bigint as so_luong
from quyen_bang qb where qb.vai_tro = 'anon'
union all
select 'authenticated_quyen_bang (mong đợi 51)', count(*)
from quyen_bang qb where qb.vai_tro = 'authenticated'
union all
select 'authenticated_quyen_thua (mong đợi 24)', count(*)
from quyen_bang qb
where qb.vai_tro = 'authenticated' and qb.quyen in ('TRUNCATE', 'REFERENCES', 'TRIGGER')
union all
select 'quyen_sequence (mong đợi 2)', count(*)
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join (values ('anon'), ('authenticated')) as v(vai_tro)
where n.nspname = 'public'
  and c.relkind = 'S'
  and has_sequence_privilege(v.vai_tro, c.oid, 'USAGE')
union all
select 'anon_goi_ham (mong đợi 3)', count(*)
from ham h where has_function_privilege('anon', h.oid, 'EXECUTE')
union all
select 'authenticated_goi_ham (mong đợi 26)', count(*)
from ham h where has_function_privilege('authenticated', h.oid, 'EXECUTE')
union all
select 'quyen_mac_dinh (mong đợi 24)', count(*)
from pg_default_acl d
join pg_namespace n on n.oid = d.defaclnamespace
cross join lateral aclexplode(d.defaclacl) as acl
where n.nspname = 'public'
  and pg_get_userbyid(d.defaclrole) = 'postgres'
  and pg_get_userbyid(acl.grantee) in ('anon', 'authenticated')
union all
select 'tong_ham (mong đợi 35)', count(*) from ham h
union all
select 'trigger_gioi_han (mong đợi 0)', count(*)
from pg_trigger t
where t.tgrelid = 'public.audit_log'::regclass
  and t.tgname = 'audit_log_enforce_limits'
  and t.tgenabled = 'O'
union all
select 'bang_chua_bat_rls (mong đợi 0)', count(*) from bang b where not b.relrowsecurity
union all
select 'policy_public (mong đợi 18)', count(*) from pg_policies po where po.schemaname = 'public'
union all
select 'policy_storage (mong đợi 3)', count(*) from pg_policies po where po.schemaname = 'storage'
union all
select 'gioi_han_file_byte (mong đợi 26214400)', b.file_size_limit
from storage.buckets b where b.id = 'place-photos'
union all
select 'quan (mong đợi 9)', count(*) from public.places p
union all
select 'quan_da_xoa (mong đợi 2)', count(*) from public.places p where p.deleted_at is not null
union all
select 'phien_ban (mong đợi 15)', count(*) from public.place_versions v
union all
select 'de_xuat (mong đợi 4)', count(*) from public.place_proposals pr
union all
select 'nhat_ky (mong đợi 29)', count(*) from public.audit_log al
union all
select 'anh (mong đợi 3)', count(*) from public.photos ph
union all
select 'nguoi_dung (mong đợi 4)', count(*)
from auth.users u
where u.deleted_at is null
  and u.is_anonymous is not true
union all
select 'vai_tro (mong đợi 2)', count(*) from public.user_roles ur
order by muc;


-- ===== PHẦN SAU: chạy SAU migration 20261223000100 =====
-- Cột: muc | so_luong. 8 mục dữ liệu phải bằng PHẦN TRƯỚC.
with bang as (
  select c.oid, c.relrowsecurity
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
),
quyen_bang as (
  select v.vai_tro, q.quyen
  from bang b
  cross join (values ('anon'), ('authenticated')) as v(vai_tro)
  cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
                     ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as q(quyen)
  where has_table_privilege(v.vai_tro, b.oid, q.quyen)
),
ham as (
  select pr.oid
  from pg_proc pr
  join pg_namespace n on n.oid = pr.pronamespace
  where n.nspname = 'public'
)
select 'anon_quyen_bang (mong đợi 0)'::text as muc, count(*)::bigint as so_luong
from quyen_bang qb where qb.vai_tro = 'anon'
union all
select 'authenticated_quyen_bang (mong đợi 26)', count(*)
from quyen_bang qb where qb.vai_tro = 'authenticated'
union all
select 'authenticated_quyen_thua (mong đợi 0)', count(*)
from quyen_bang qb
where qb.vai_tro = 'authenticated' and qb.quyen in ('TRUNCATE', 'REFERENCES', 'TRIGGER')
union all
select 'quyen_sequence (mong đợi 0)', count(*)
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join (values ('anon'), ('authenticated')) as v(vai_tro)
where n.nspname = 'public'
  and c.relkind = 'S'
  and has_sequence_privilege(v.vai_tro, c.oid, 'USAGE')
union all
select 'anon_goi_ham (mong đợi 0)', count(*)
from ham h where has_function_privilege('anon', h.oid, 'EXECUTE')
union all
select 'authenticated_goi_ham (mong đợi 24)', count(*)
from ham h where has_function_privilege('authenticated', h.oid, 'EXECUTE')
union all
select 'quyen_mac_dinh (mong đợi 0)', count(*)
from pg_default_acl d
join pg_namespace n on n.oid = d.defaclnamespace
cross join lateral aclexplode(d.defaclacl) as acl
where n.nspname = 'public'
  and pg_get_userbyid(d.defaclrole) = 'postgres'
  and pg_get_userbyid(acl.grantee) in ('anon', 'authenticated')
union all
select 'tong_ham (mong đợi 43)', count(*) from ham h
union all
select 'trigger_gioi_han (mong đợi 1)', count(*)
from pg_trigger t
where t.tgrelid = 'public.audit_log'::regclass
  and t.tgname = 'audit_log_enforce_limits'
  and t.tgenabled = 'O'
union all
select 'bang_chua_bat_rls (mong đợi 0)', count(*) from bang b where not b.relrowsecurity
union all
select 'policy_public (mong đợi 18)', count(*) from pg_policies po where po.schemaname = 'public'
union all
select 'policy_storage (mong đợi 3)', count(*) from pg_policies po where po.schemaname = 'storage'
union all
select 'gioi_han_file_byte (mong đợi 10485760)', b.file_size_limit
from storage.buckets b where b.id = 'place-photos'
union all
select 'quan (mong đợi 9)', count(*) from public.places p
union all
select 'quan_da_xoa (mong đợi 2)', count(*) from public.places p where p.deleted_at is not null
union all
select 'phien_ban (mong đợi 15)', count(*) from public.place_versions v
union all
select 'de_xuat (mong đợi 4)', count(*) from public.place_proposals pr
union all
select 'nhat_ky (mong đợi 29)', count(*) from public.audit_log al
union all
select 'anh (mong đợi 3)', count(*) from public.photos ph
union all
select 'nguoi_dung (mong đợi 4)', count(*)
from auth.users u
where u.deleted_at is null
  and u.is_anonymous is not true
union all
select 'vai_tro (mong đợi 2)', count(*) from public.user_roles ur
order by muc;
