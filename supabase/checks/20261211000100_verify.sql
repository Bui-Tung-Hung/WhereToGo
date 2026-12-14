-- WhereToGo — kiểm tra cho migration 20261211000100 và 20261211000200 (docs/PLAN-SELFHOST-2A.md mục 2.4)
-- CHỈ ĐỌC. Chạy trong SQL Editor nên KHÔNG dùng auth.uid() (sẽ là NULL).
-- Mỗi phần là MỘT câu select: bôi đen đúng một phần rồi bấm Run, gửi lại toàn bộ bảng kết quả.


-- ===== PHẦN TRƯỚC: chạy NGAY TRƯỚC migration 20261211000100 =====
-- Mong đợi (2026-12-11): places 5, categories 13, tags 3, place_categories 5, place_tags 0,
-- photos 0, visits 0, swipe_events 7, auth.users 4.
select 'places'::text as bang, count(*) as so_dong from public.places
union all select 'categories', count(*) from public.categories
union all select 'tags', count(*) from public.tags
union all select 'place_categories', count(*) from public.place_categories
union all select 'place_tags', count(*) from public.place_tags
union all select 'photos', count(*) from public.photos
union all select 'visits', count(*) from public.visits
union all select 'swipe_events', count(*) from public.swipe_events
union all select 'auth.users', count(*) from auth.users
order by bang;


-- ===== PHẦN SAU-1: chạy SAU migration 20261211000100 VÀ đoạn "đặt chủ" =====
-- Cột: muc | chi_tiet | so_luong
select 'quan_da_duyet (mong đợi 5)'::text as muc,
       null::text as chi_tiet,
       count(*) as so_luong
from public.places p
where p.review_status = 'approved'
union all
select 'quan_chua_duyet (mong đợi 0)', null, count(*)
from public.places p
where p.review_status <> 'approved'
union all
select 'du_lieu_rieng (mong đợi 5)', 'dòng place_user_state', count(*)
from public.place_user_state s
union all
select 'diem_lech (mong đợi 0)', 'quán có điểm vuốt cũ khác điểm riêng của người tạo', count(*)
from public.places p
left join public.place_user_state s on s.place_id = p.id and s.user_id = p.user_id
where s.interest_score is distinct from p.interest_score
union all
select 'nhom (mong đợi 4: Chỗ chơi, Du lịch, Quán ăn, Quán uống)',
       string_agg(c.name, ', ' order by c.name), count(*)
from public.categories c
union all
select 'nhan (mong đợi 1: Hẹn hò)', string_agg(t.name, ', ' order by t.name), count(*)
from public.tags t
union all
select 'quan_nhom (mong đợi 4)', 'dòng place_categories', count(*)
from public.place_categories pc
union all
select 'quan_khong_nhom (mong đợi 1: Chung cư The Easter City)',
       string_agg(p.name, ', ' order by p.name), count(*)
from public.places p
where not exists (select 1 from public.place_categories pc where pc.place_id = p.id)
union all
select 'admin (mong đợi 1)', null, count(*)
from public.user_roles ur
where ur.role = 'admin'
union all
select 'chu (mong đợi 1)', null, count(*)
from public.app_owner ao
union all
select 'policy_owner_all (mong đợi 0)', 'policy owner_all còn trong schema public', count(*)
from pg_policies pol
where pol.schemaname = 'public' and pol.policyname = 'owner_all'
union all
select 'policy_storage_cu (mong đợi 0)', 'place_photos_select_own, _insert_own, _delete_own', count(*)
from pg_policies pol
where pol.schemaname = 'storage'
  and pol.tablename = 'objects'
  and pol.policyname in ('place_photos_select_own', 'place_photos_insert_own', 'place_photos_delete_own')
order by muc;


-- ===== PHẦN SAU-2: chạy SAU migration 20261211000200 =====
-- Cột: muc | chi_tiet | so_luong. Mọi dòng mong đợi 0.
select 'cot_rieng_con_lai (mong đợi 0)'::text as muc,
       'rating, notes, status, interest_score, favorited_at trong places'::text as chi_tiet,
       count(*) as so_luong
from information_schema.columns c
where c.table_schema = 'public'
  and c.table_name = 'places'
  and c.column_name in ('rating', 'notes', 'status', 'interest_score', 'favorited_at')
union all
select 'cot_user_id_thua (mong đợi 0)', 'user_id trong categories, tags, place_categories, place_tags', count(*)
from information_schema.columns c
where c.table_schema = 'public'
  and c.table_name in ('categories', 'tags', 'place_categories', 'place_tags')
  and c.column_name = 'user_id'
union all
select 'ham_seed_con_lai (mong đợi 0)', 'seed_default_categories, seed_default_tags', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
  and pr.proname in ('seed_default_categories', 'seed_default_tags')
order by muc;
