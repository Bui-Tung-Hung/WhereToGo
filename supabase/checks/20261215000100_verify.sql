-- WhereToGo — kiểm tra cho migration 20261215000100 và 20261215000200 (docs/PLAN-SELFHOST-2B.md mục 2.4)
-- CHỈ ĐỌC. Chạy trong SQL Editor nên KHÔNG dùng auth.uid() (sẽ là NULL).
-- Mỗi phần là MỘT câu select: bôi đen đúng một phần rồi bấm Run, gửi lại toàn bộ bảng kết quả.


-- ===== PHẦN TRƯỚC: chạy NGAY TRƯỚC migration 20261215000100 =====
-- Mong đợi (2026-12-15): places 7, place_user_state 8, categories 4, tags 1, place_categories 6,
-- place_tags 0, photos 0, visits 1, swipe_events 7, storage.objects (place-photos) 0, user_roles 1.
select 'places'::text as bang, count(*) as so_dong from public.places
union all select 'place_user_state', count(*) from public.place_user_state
union all select 'categories', count(*) from public.categories
union all select 'tags', count(*) from public.tags
union all select 'place_categories', count(*) from public.place_categories
union all select 'place_tags', count(*) from public.place_tags
union all select 'photos', count(*) from public.photos
union all select 'visits', count(*) from public.visits
union all select 'swipe_events', count(*) from public.swipe_events
union all select 'storage.objects (place-photos)', count(*)
  from storage.objects o where o.bucket_id = 'place-photos'
union all select 'user_roles', count(*) from public.user_roles
order by bang;


-- ===== PHẦN SAU-1: chạy SAU migration 20261215000100 =====
-- Cột: muc | chi_tiet | so_luong
select 'quan (mong đợi 7)'::text as muc,
       null::text as chi_tiet,
       count(*) as so_luong
from public.places p
union all
select 'phien_ban (mong đợi 7)', 'dòng place_versions', count(*)
from public.place_versions v
union all
select 'quan_khong_co_dung_1_phien_ban (mong đợi 0)', string_agg(p.name, ', ' order by p.name), count(*)
from public.places p
where (select count(*) from public.place_versions v where v.place_id = p.id) <> 1
union all
select 'nhat_ky (mong đợi 0)', 'dòng audit_log', count(*)
from public.audit_log al
union all
select 'de_xuat (mong đợi 0)', 'dòng place_proposals', count(*)
from public.place_proposals pr
union all
select 'quan_da_xoa (mong đợi 0)', null, count(*)
from public.places p
where p.deleted_at is not null
union all
select 'cot_moi (mong đợi 3)', 'review_note, deleted_at, deleted_by trong places', count(*)
from information_schema.columns c
where c.table_schema = 'public'
  and c.table_name = 'places'
  and c.column_name in ('review_note', 'deleted_at', 'deleted_by')
union all
select 'ham_app (mong đợi 14)', '14 hàm cho app, đều security definer', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.prosecdef
  and pr.proname in (
    'create_place', 'update_place', 'delete_place', 'undelete_place',
    'approve_place', 'reject_place', 'resubmit_place',
    'submit_edit_proposal', 'submit_delete_proposal', 'withdraw_proposal',
    'approve_proposal', 'reject_proposal', 'restore_place_version', 'set_user_role')
union all
select 'ham_noi_bo_goi_duoc (mong đợi 0)', 'authenticated gọi được hàm nội bộ', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.proname in (
    'audit_user_label', 'write_audit_log', 'place_snapshot',
    'prepare_place_payload', 'apply_place_payload', 'record_place_version')
  and has_function_privilege('authenticated', pr.oid, 'EXECUTE')
union all
select 'ham_anh_mo_coi_definer (mong đợi 1)', 'list_orphan_photo_paths là security definer', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.proname = 'list_orphan_photo_paths'
  and pr.prosecdef
union all
select 'trigger_moi (mong đợi 4)',
       string_agg(t.tgname, ', ' order by t.tgname), count(*)
from pg_trigger t
where not t.tgisinternal
  and t.tgname in ('audit_log_no_update_delete', 'audit_log_no_truncate', 'categories_audit', 'tags_audit')
union all
select 'policy_storage (mong đợi 3)', 'place_photos_select, _insert, _delete', count(*)
from pg_policies pol
where pol.schemaname = 'storage'
  and pol.tablename = 'objects'
  and pol.policyname in ('place_photos_select', 'place_photos_insert', 'place_photos_delete')
order by muc;


-- ===== PHẦN SAU-2: chạy SAU migration 20261215000200 =====
-- Cột: muc | chi_tiet | so_luong. Mọi dòng mong đợi 0.
select 'quyen_ghi_bang (mong đợi 0)'::text as muc,
       'insert/update/delete của authenticated trên places, place_categories, place_tags, photos'::text
         as chi_tiet,
       count(*) as so_luong
from information_schema.table_privileges tp
where tp.grantee = 'authenticated'
  and tp.table_schema = 'public'
  and tp.table_name in ('places', 'place_categories', 'place_tags', 'photos')
  and tp.privilege_type in ('INSERT', 'UPDATE', 'DELETE')
union all
select 'quyen_ghi_cot (mong đợi 0)', 'quyền theo cột insert/update của authenticated trên places', count(*)
from information_schema.column_privileges cp
where cp.grantee = 'authenticated'
  and cp.table_schema = 'public'
  and cp.table_name = 'places'
  and cp.privilege_type in ('INSERT', 'UPDATE')
union all
select 'policy_ghi_cu (mong đợi 0)', '10 policy ghi thẳng của places, place_categories, place_tags, photos', count(*)
from pg_policies pol
where pol.schemaname = 'public'
  and pol.policyname in (
    'places_insert', 'places_update', 'places_delete',
    'place_categories_insert', 'place_categories_delete',
    'place_tags_insert', 'place_tags_delete',
    'photos_insert', 'photos_update', 'photos_delete')
order by muc;
