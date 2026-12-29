-- WhereToGo — kiểm tra cho migration 20261229000100 (docs/PLAN-Y7.md mục 2.2)
-- CHỈ ĐỌC. Chạy trong SQL Editor nên KHÔNG dùng auth.uid() (sẽ là NULL).
-- Mỗi phần là MỘT câu select: bôi đen đúng một phần rồi bấm Run, gửi lại toàn bộ bảng kết quả.
-- Số ghi ở đây đọc ngày 2026-12-29. Mục có dấu * tăng theo khi có người vuốt thêm: PHẦN SAU phải
-- bằng PHẦN TRƯỚC, không nhất thiết bằng số ghi ở đây.


-- ===== PHẦN TRƯỚC: chạy NGAY TRƯỚC migration 20261229000100 =====
-- Cột: muc | so_luong. cap_vuot_thieu_dong_rieng khác 0 thì dừng: có lượt thả tim sẽ không được đếm.
select 'cot_like_count (mong đợi 0)'::text as muc, count(*)::bigint as so_luong
from pg_attribute a
where a.attrelid = 'public.place_user_state'::regclass
  and a.attname = 'like_count'
  and not a.attisdropped
union all
select 'rang_buoc_khong_am (mong đợi 0)', count(*)
from pg_constraint c
where c.conrelid = 'public.place_user_state'::regclass
  and c.contype = 'c'
  and pg_get_constraintdef(c.oid) like '%like_count >= 0%'
union all
select 'tong_ham (mong đợi 45)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
union all
select 'trigger_luot_vuot_dang_bat (mong đợi 2)', count(*)
from pg_trigger t
where t.tgrelid = 'public.swipe_events'::regclass
  and t.tgfoid = 'public.apply_swipe_event_to_score()'::regprocedure
  and t.tgenabled = 'O'
union all
select 'dong_du_lieu_rieng * (mong đợi 16)', count(*) from public.place_user_state s
union all
select 'ngoi_sao * (mong đợi 2)', count(*)
from public.place_user_state s
where s.favorited_at is not null
union all
select 'tong_diem_hung_thu * (mong đợi -2)', coalesce(sum(s.interest_score), 0)
from public.place_user_state s
union all
select 'luot_vuot * (mong đợi 16)', count(*) from public.swipe_events e
union all
select 'luot_tha_tim * (mong đợi 7)', count(*)
from public.swipe_events e
where e.delta = 1
union all
select 'cap_vuot_thieu_dong_rieng (mong đợi 0)', count(*)
from (select distinct e.user_id, e.place_id from public.swipe_events e) p
where not exists (
  select 1
  from public.place_user_state s
  where s.user_id = p.user_id and s.place_id = p.place_id
)
union all
select 'quan_da_tha_tim * (mong đợi 5)', count(*)
from (select distinct e.user_id, e.place_id from public.swipe_events e where e.delta = 1) p
union all
select 'goi_thang_ham_trigger (mong đợi 0)', count(*)
from (values ('anon'), ('authenticated')) as r(vai_tro)
where has_function_privilege(r.vai_tro, 'public.apply_swipe_event_to_score()', 'EXECUTE')
order by muc;


-- ===== PHẦN SAU: chạy SAU migration 20261229000100 =====
-- Cột: muc | so_luong. Mục có dấu * phải bằng PHẦN TRƯỚC; tong_like_count phải bằng luot_tha_tim.
with luot_tim as (
  select e.user_id, e.place_id, count(*) as so_luot
  from public.swipe_events e
  where e.delta = 1
  group by e.user_id, e.place_id
)
select 'cot_like_count (mong đợi 1)'::text as muc, count(*)::bigint as so_luong
from pg_attribute a
where a.attrelid = 'public.place_user_state'::regclass
  and a.attname = 'like_count'
  and not a.attisdropped
union all
select 'rang_buoc_khong_am (mong đợi 1)', count(*)
from pg_constraint c
where c.conrelid = 'public.place_user_state'::regclass
  and c.contype = 'c'
  and pg_get_constraintdef(c.oid) like '%like_count >= 0%'
union all
select 'tong_ham (mong đợi 45)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
union all
select 'trigger_luot_vuot_dang_bat (mong đợi 2)', count(*)
from pg_trigger t
where t.tgrelid = 'public.swipe_events'::regclass
  and t.tgfoid = 'public.apply_swipe_event_to_score()'::regprocedure
  and t.tgenabled = 'O'
union all
select 'dong_du_lieu_rieng * (bằng PHẦN TRƯỚC)', count(*) from public.place_user_state s
union all
select 'ngoi_sao * (bằng PHẦN TRƯỚC)', count(*)
from public.place_user_state s
where s.favorited_at is not null
union all
select 'tong_diem_hung_thu * (bằng PHẦN TRƯỚC)', coalesce(sum(s.interest_score), 0)
from public.place_user_state s
union all
select 'luot_vuot * (bằng PHẦN TRƯỚC)', count(*) from public.swipe_events e
union all
select 'luot_tha_tim * (bằng PHẦN TRƯỚC)', count(*)
from public.swipe_events e
where e.delta = 1
union all
select 'cap_vuot_thieu_dong_rieng (mong đợi 0)', count(*)
from (select distinct e.user_id, e.place_id from public.swipe_events e) p
where not exists (
  select 1
  from public.place_user_state s
  where s.user_id = p.user_id and s.place_id = p.place_id
)
union all
select 'tong_like_count (mong đợi bằng luot_tha_tim)', coalesce(sum(s.like_count), 0)
from public.place_user_state s
union all
select 'quan_da_tha_tim * (bằng PHẦN TRƯỚC)', count(*)
from public.place_user_state s
where s.like_count > 0
union all
select 'like_count_lech (mong đợi 0)', count(*)
from public.place_user_state s
left join luot_tim l on l.user_id = s.user_id and l.place_id = s.place_id
where s.like_count <> coalesce(l.so_luot, 0)
union all
select 'goi_thang_ham_trigger (mong đợi 0)', count(*)
from (values ('anon'), ('authenticated')) as r(vai_tro)
where has_function_privilege(r.vai_tro, 'public.apply_swipe_event_to_score()', 'EXECUTE')
order by muc;
