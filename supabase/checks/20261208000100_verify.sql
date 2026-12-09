-- WhereToGo — kiểm tra cho việc chuyển sang tự host và migration 20261208000100 (docs/PLAN-SELFHOST-1.md mục 3.2)
-- CHỈ ĐỌC. Chạy trong SQL Editor nên KHÔNG dùng auth.uid() (sẽ là NULL).
-- Mỗi phần là MỘT câu select: bôi đen đúng một phần rồi bấm Run, gửi lại toàn bộ bảng kết quả.


-- ===== PHẦN 0: đếm dòng =====
-- Chạy 2 lần: ở SQL Editor của CLOUD ngay trước khi dump, và ở Studio của LAPTOP ngay sau restore.
-- Hai kết quả phải giống hệt nhau.
select 'places'::text as bang, count(*) as so_dong from public.places
union all select 'tags', count(*) from public.tags
union all select 'place_tags', count(*) from public.place_tags
union all select 'photos', count(*) from public.photos
union all select 'visits', count(*) from public.visits
union all select 'categories', count(*) from public.categories
union all select 'place_categories', count(*) from public.place_categories
union all select 'swipe_events', count(*) from public.swipe_events
union all select 'auth.users', count(*) from auth.users
union all select 'auth.identities', count(*) from auth.identities
order by bang;


-- ===== PHẦN TRƯỚC: bảng ánh xạ ảnh =====
-- Chạy trên LAPTOP, sau restore, TRƯỚC migration 20261208000100. Mong đợi: 9 dòng (bằng `photos` ở PHẦN 0).
-- Lưu kết quả vào ~/wheretogo/migration/photo-map.txt (migration sẽ xoá cột drive_file_id).
select pl.name as quan,
       p.position as vi_tri,
       p.id as photo_id,
       p.drive_file_id,
       p.mime_type,
       p.size_bytes,
       p.user_id::text || '/' || p.place_id::text || '/' || p.id::text || '.' ||
         case p.mime_type when 'image/png' then 'png' when 'image/webp' then 'webp' else 'jpg' end
         as storage_path
from public.photos p
join public.places pl on pl.id = p.place_id
order by pl.name, p.position;


-- ===== PHẦN SAU-1: chạy ngay SAU migration 20261208000100 =====
-- Cột: muc | chi_tiet | so_luong
select 'bucket (mong đợi public=false, limit=26214400, 3 loại ảnh)'::text as muc,
       'public=' || b.public::text
         || ' limit=' || coalesce(b.file_size_limit::text, 'null')
         || ' mime=' || coalesce(array_to_string(b.allowed_mime_types, ','), 'null') as chi_tiet,
       null::bigint as so_luong
from storage.buckets b
where b.id = 'place-photos'
union all
select 'policy_anh (mong đợi 3)', 'policy trên storage.objects tên place_photos_*', count(*)
from pg_policies pol
where pol.schemaname = 'storage' and pol.tablename = 'objects' and pol.policyname like 'place\_photos\_%'
union all
select 'cot_drive_file_id (mong đợi 0)', 'cột drive_file_id còn trong public.photos', count(*)
from information_schema.columns c
where c.table_schema = 'public' and c.table_name = 'photos' and c.column_name = 'drive_file_id'
union all
select 'bang_google_credentials (mong đợi true)',
       'da_xoa=' || (to_regclass('public.google_credentials') is null)::text,
       null::bigint
union all
select 'anh_khong_duong_dan (mong đợi 0)', 'dòng photos có storage_path rỗng', count(*)
from public.photos p
where p.storage_path is null or p.storage_path = ''
order by muc;


-- ===== PHẦN SAU-2: chạy SAU khi xoá 9 dòng ảnh thử (P29) (chạy lại ở GATE D) =====
-- Mong đợi: mọi da_co_file = true; dòng file_mo_coi = 0.
select p.storage_path,
       (o.id is not null) as da_co_file,
       o.metadata->>'size' as kich_thuoc
from public.photos p
left join storage.objects o on o.bucket_id = 'place-photos' and o.name = p.storage_path
union all
select 'file_mo_coi (mong đợi 0)', null::boolean, count(*)::text
from storage.objects o
where o.bucket_id = 'place-photos'
  and not exists (select 1 from public.photos p where p.storage_path = o.name)
order by 1;
