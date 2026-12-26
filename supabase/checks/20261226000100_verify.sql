-- WhereToGo — kiểm tra cho migration 20261226000100 (docs/PLAN-Y8.md mục 2.3)
-- CHỈ ĐỌC. Chạy trong SQL Editor nên KHÔNG dùng auth.uid() (sẽ là NULL).
-- Mỗi phần là MỘT câu select: bôi đen đúng một phần rồi bấm Run, gửi lại toàn bộ bảng kết quả.
-- Số ghi ở đây đọc ngày 2026-12-26.


-- ===== PHẦN TRƯỚC: chạy NGAY TRƯỚC migration 20261226000100 =====
-- Cột: muc | so_luong. tong_nhom khác 4 thì dừng: có nhóm sẽ không được gắn lựa chọn nào.
select 'cot_moi_cua_tags (mong đợi 0)'::text as muc, count(*)::bigint as so_luong
from pg_attribute a
where a.attrelid = 'public.tags'::regclass
  and a.attname in ('facet', 'position')
  and not a.attisdropped
union all
select 'bang_tag_categories (mong đợi 0)', count(*)
from pg_class k
where k.oid = to_regclass('public.tag_categories')
union all
select 'tong_ham (mong đợi 43)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
union all
select 'trigger_tags_audit_dang_bat (mong đợi 1)', count(*)
from pg_trigger t
where t.tgrelid = 'public.tags'::regclass
  and t.tgname = 'tags_audit'
  and t.tgenabled = 'O'
union all
select 'trigger_nhom_moi (mong đợi 0)', count(*)
from pg_trigger t
where t.tgrelid = 'public.categories'::regclass
  and t.tgname = 'categories_link_default_tags'
union all
select 'nhom (mong đợi 4)', count(*)
from public.categories c
where lower(c.name) in (lower('Quán ăn'), lower('Quán uống'), lower('Chỗ chơi'), lower('Du lịch'))
union all
select 'tong_nhom (mong đợi 4)', count(*) from public.categories c
union all
select 'lua_chon (mong đợi 1)', count(*) from public.tags t
union all
select 'quan_gan_hen_ho (mong đợi 1)', count(*)
from public.place_tags pt
join public.tags t on t.id = pt.tag_id
where lower(t.name) = lower('Hẹn hò')
union all
select 'dong_nhat_ky_nhan (ghi lại để so với PHẦN SAU)', count(*)
from public.audit_log al
where al.action like 'tag\_%'
order by muc;


-- ===== PHẦN SAU: chạy SAU migration 20261226000100 =====
-- Cột: muc | so_luong. dong_nhat_ky_nhan phải bằng PHẦN TRƯỚC.
with cap_tung_nhom as (
  select c.name, count(tc.tag_id) as so_cap
  from public.categories c
  left join public.tag_categories tc on tc.category_id = c.id
  group by c.id, c.name
),
ham_moi as (
  select pr.oid
  from pg_proc pr
  join pg_namespace n on n.oid = pr.pronamespace
  where n.nspname = 'public'
    and pr.proname in ('save_tag', 'link_default_tags')
)
select 'cot_moi_cua_tags (mong đợi 2)'::text as muc, count(*)::bigint as so_luong
from pg_attribute a
where a.attrelid = 'public.tags'::regclass
  and a.attname in ('facet', 'position')
  and not a.attisdropped
union all
select 'bang_tag_categories (mong đợi 1)', count(*)
from pg_class k
where k.oid = to_regclass('public.tag_categories')
  and k.relrowsecurity
union all
select 'tong_ham (mong đợi 45)', count(*)
from pg_proc pr
join pg_namespace n on n.oid = pr.pronamespace
where n.nspname = 'public'
union all
select 'trigger_tags_audit_dang_bat (mong đợi 1)', count(*)
from pg_trigger t
where t.tgrelid = 'public.tags'::regclass
  and t.tgname = 'tags_audit'
  and t.tgenabled = 'O'
union all
select 'trigger_nhom_moi (mong đợi 1)', count(*)
from pg_trigger t
where t.tgrelid = 'public.categories'::regclass
  and t.tgname = 'categories_link_default_tags'
  and t.tgenabled = 'O'
union all
select 'nhom (mong đợi 4)', count(*)
from public.categories c
where lower(c.name) in (lower('Quán ăn'), lower('Quán uống'), lower('Chỗ chơi'), lower('Du lịch'))
union all
select 'tong_nhom (mong đợi 4)', count(*) from public.categories c
union all
select 'lua_chon (mong đợi 32)', count(*) from public.tags t
union all
select 'cap_lua_chon_nhom (mong đợi 74)', count(*) from public.tag_categories tc
union all
select 'cap_moi_nhom_sai (mong đợi 0)', count(*)
from cap_tung_nhom n
where n.so_cap <> case lower(n.name)
    when lower('Quán ăn') then 24
    when lower('Quán uống') then 20
    when lower('Chỗ chơi') then 16
    when lower('Du lịch') then 14
    else -1
  end
union all
select 'quan_gan_hen_ho (mong đợi 1)', count(*)
from public.place_tags pt
join public.tags t on t.id = pt.tag_id
where lower(t.name) = lower('Hẹn hò')
union all
select 'dong_nhat_ky_nhan (mong đợi bằng PHẦN TRƯỚC)', count(*)
from public.audit_log al
where al.action like 'tag\_%'
union all
select 'anon_quyen_tag_categories (mong đợi 0)', count(*)
from (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'),
             ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as q(quyen)
where has_table_privilege('anon', 'public.tag_categories', q.quyen)
union all
select 'authenticated_ghi_tag_categories (mong đợi 0)', count(*)
from (values ('INSERT'), ('UPDATE'), ('DELETE'),
             ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) as q(quyen)
where has_table_privilege('authenticated', 'public.tag_categories', q.quyen)
union all
select 'anon_goi_ham_moi (mong đợi 0)', count(*)
from ham_moi h
where has_function_privilege('anon', h.oid, 'EXECUTE')
union all
select 'authenticated_goi_ham_moi (mong đợi 1)', count(*)
from ham_moi h
where has_function_privilege('authenticated', h.oid, 'EXECUTE')
order by muc;
