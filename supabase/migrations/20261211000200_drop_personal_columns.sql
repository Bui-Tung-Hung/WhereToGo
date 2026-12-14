-- WhereToGo — xoá cột riêng cũ của places, cột user_id thừa của nhóm/nhãn, hàm seed
-- Đợt 2a tự host (docs/PLAN-SELFHOST-2A.md mục 2.3).
-- CHỈ chạy SAU GATE C (web 0.4.0 đã lên và đã thử trên iPhone): web cũ còn đọc các cột này.
-- Chạy SAU supabase/migrations/20261211000100_shared_catalog_roles.sql. Chạy lại vẫn an toàn.

begin;

-- updated_at chỉ đổi khi sửa trường chung (P10)
drop trigger if exists places_set_updated_at on public.places;

create trigger places_set_updated_at
  before update of name, address, latitude, longitude, google_maps_url, google_place_ref,
    price_min_vnd, price_max_vnd, opening_hours, story
  on public.places
  for each row
  execute function public.set_updated_at();

-- Dữ liệu riêng đã chuyển sang place_user_state (migration 1, bước C)
alter table public.places
  drop column if exists rating,
  drop column if exists notes,
  drop column if exists status,
  drop column if exists interest_score,
  drop column if exists favorited_at;

-- Nhóm, nhãn đã là bộ chung (migration 1, bước E)
alter table public.categories drop column if exists user_id;
alter table public.tags drop column if exists user_id;
alter table public.place_categories drop column if exists user_id;
alter table public.place_tags drop column if exists user_id;

drop function if exists public.seed_default_categories();
drop function if exists public.seed_default_tags();

commit;
