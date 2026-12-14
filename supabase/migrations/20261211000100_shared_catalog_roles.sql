-- WhereToGo — kho quán chung, vai trò user/manager/admin, dữ liệu riêng từng người
-- Đợt 2a tự host (docs/PLAN-SELFHOST-2A.md mục 2.1). Chỉ THÊM và đổi quyền: web cũ vẫn chạy được.
-- Chạy đúng MỘT lần trong SQL Editor, SAU "PHẦN TRƯỚC" của supabase/checks/20261211000100_verify.sql
-- và TRƯỚC đoạn "đặt chủ" (mục 2.2 của kế hoạch). Chạy lại sẽ báo lỗi ở bước A và không đổi gì.
-- Mọi policy và hàm có truy vấn con đều ghi rõ tên bảng cho mọi cột (bài học P30).

begin;

-- A. Vai trò (P1–P4)
create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'manager', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_roles_set_updated_at
  before update on public.user_roles
  for each row
  execute function public.set_updated_at();

-- Đúng 1 dòng: tài khoản chủ. Id KHÔNG ghi ở đây, user tự chèn bằng đoạn "đặt chủ" (P2).
create table public.app_owner (
  user_id uuid primary key references auth.users(id) on delete restrict,
  singleton boolean not null default true unique check (singleton)
);

-- Không có policy: app chỉ đọc vai trò qua các hàm security definer bên dưới.
alter table public.user_roles enable row level security;
alter table public.app_owner enable row level security;

revoke all on public.user_roles, public.app_owner from anon, authenticated;
grant select on public.user_roles, public.app_owner to service_role;

-- Vai trò của người đang đăng nhập; không có dòng thì là 'user'.
create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select ur.role from public.user_roles ur where ur.user_id = auth.uid()),
    'user'
  );
$$;

-- Người đang đăng nhập có vai trò bằng hoặc cao hơn `required` không (user < manager < admin).
-- Tên vai trò sai thì false.
create or replace function public.has_role(required text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    array_position(array['user', 'manager', 'admin'], public.my_role())
      >= array_position(array['user', 'manager', 'admin'], required),
    false
  );
$$;

-- Không ai sửa hay xoá dòng vai trò của chủ; chèn dòng của chủ chỉ được với vai trò admin (P3).
create or replace function public.protect_owner_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.role <> 'admin'
      and exists (select 1 from public.app_owner ao where ao.user_id = new.user_id) then
      raise exception 'owner_role_locked';
    end if;
    return new;
  end if;

  if exists (select 1 from public.app_owner ao where ao.user_id = old.user_id) then
    raise exception 'owner_role_locked';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger user_roles_protect_owner
  before insert or update or delete on public.user_roles
  for each row
  execute function public.protect_owner_role();

revoke execute on function public.my_role() from public, anon;
revoke execute on function public.has_role(text) from public, anon;
grant execute on function public.my_role() to authenticated;
grant execute on function public.has_role(text) to authenticated;
revoke execute on function public.protect_owner_role() from public, anon, authenticated;

-- B. Trạng thái duyệt của quán (P5–P8)
alter table public.places
  add column review_status text not null default 'pending'
    check (review_status in ('pending', 'approved', 'rejected'));

-- Cả 5 quán hiện có thành quán chung đã duyệt (không đổi updated_at: cột này không nằm trong trigger).
update public.places set review_status = 'approved';

-- Quán do manager/admin thêm được duyệt ngay, còn lại chờ duyệt (P7).
create or replace function public.set_place_review_status()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.review_status := case when public.has_role('manager') then 'approved' else 'pending' end;
  return new;
end;
$$;

create trigger places_set_review_status
  before insert on public.places
  for each row
  execute function public.set_place_review_status();

-- Người đang đăng nhập thấy quán này không (P5).
create or replace function public.can_view_place(p_place_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.places p
    where p.id = p_place_id
      and (p.review_status = 'approved' or p.user_id = auth.uid() or public.has_role('manager'))
  );
$$;

-- Người đang đăng nhập sửa, xoá được quán này không (P6).
create or replace function public.can_edit_place(p_place_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.places p
    where p.id = p_place_id
      and (public.has_role('manager') or (p.user_id = auth.uid() and p.review_status <> 'approved'))
  );
$$;

revoke execute on function public.can_view_place(uuid) from public, anon;
revoke execute on function public.can_edit_place(uuid) from public, anon;
grant execute on function public.can_view_place(uuid) to authenticated;
grant execute on function public.can_edit_place(uuid) to authenticated;

-- App không ghi được review_status, user_id, created_at (P7). rating, notes, status, favorited_at
-- chỉ để web cũ chạy trong khoảng giữa (P21); migration 2 xoá cột thì quyền tự mất.
revoke insert, update on public.places from authenticated;

grant insert (name, address, latitude, longitude, google_maps_url, google_place_ref,
  price_min_vnd, price_max_vnd, opening_hours, story, rating, notes, status)
  on public.places to authenticated;

grant update (name, address, latitude, longitude, google_maps_url, google_place_ref,
  price_min_vnd, price_max_vnd, opening_hours, story, rating, notes, status, favorited_at)
  on public.places to authenticated;

-- C. Dữ liệu riêng của mỗi người cho mỗi quán (P9)
create table public.place_user_state (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  place_id uuid not null references public.places(id) on delete cascade,
  rating smallint check (rating between 1 and 5),
  notes text check (char_length(notes) <= 5000),
  status text not null default 'not_visited' check (status in ('interested', 'not_visited', 'visited')),
  interest_score integer not null default 0,
  favorited_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

create index place_user_state_place_idx on public.place_user_state (place_id);

create trigger place_user_state_set_updated_at
  before update on public.place_user_state
  for each row
  execute function public.set_updated_at();

-- Phần riêng của mỗi quán chuyển sang dữ liệu riêng của người đã tạo quán.
insert into public.place_user_state (user_id, place_id, rating, notes, status, interest_score, favorited_at)
select p.user_id, p.id, p.rating, p.notes, p.status, p.interest_score, p.favorited_at
from public.places p;

alter table public.place_user_state enable row level security;

revoke all on public.place_user_state from anon, authenticated;
grant select, insert, update, delete on public.place_user_state to authenticated;
grant select on public.place_user_state to service_role;

-- D. Lượt vuốt cộng vào điểm riêng của người vuốt.
-- Khi xoá: UPDATE chạm 0 dòng là bình thường (dòng riêng có thể đã bị xoá theo quán).
create or replace function public.apply_swipe_event_to_score()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.place_user_state (user_id, place_id, interest_score)
    values (new.user_id, new.place_id, new.delta)
    on conflict (user_id, place_id) do update
      set interest_score = public.place_user_state.interest_score + excluded.interest_score;
    return new;
  elsif tg_op = 'DELETE' then
    update public.place_user_state
    set interest_score = interest_score - old.delta
    where user_id = old.user_id and place_id = old.place_id;
    return old;
  end if;
  return null;
end;
$$;

-- E. Nhóm, nhãn chung: gộp theo tên, giữ dòng tạo sớm nhất (P12)
create temporary table category_map on commit drop as
select c.id as old_id,
       first_value(c.id) over (partition by lower(c.name) order by c.created_at, c.id) as keep_id
from public.categories c;

insert into public.place_categories (place_id, category_id, user_id)
select pc.place_id, m.keep_id, pc.user_id
from public.place_categories pc
join category_map m on m.old_id = pc.category_id
where m.old_id <> m.keep_id
on conflict do nothing;

delete from public.categories c
using category_map m
where c.id = m.old_id and m.old_id <> m.keep_id;

-- Bỏ nhóm "Nhà" (quán chỉ có nhóm này sẽ còn 0 nhóm, P23).
delete from public.categories where lower(name) = lower('Nhà');

create temporary table tag_map on commit drop as
select t.id as old_id,
       first_value(t.id) over (partition by lower(t.name) order by t.created_at, t.id) as keep_id
from public.tags t;

insert into public.place_tags (place_id, tag_id, user_id)
select pt.place_id, m.keep_id, pt.user_id
from public.place_tags pt
join tag_map m on m.old_id = pt.tag_id
where m.old_id <> m.keep_id
on conflict do nothing;

delete from public.tags t
using tag_map m
where t.id = m.old_id and m.old_id <> m.keep_id;

drop index public.categories_user_name_uidx;
create unique index categories_name_uidx on public.categories (lower(name));

drop index public.tags_user_name_uidx;
create unique index tags_name_uidx on public.tags (lower(name));

-- Web cũ còn gọi 2 hàm seed lúc đăng nhập: giữ tên, bỏ ruột (P22). Xoá ở migration 2.
create or replace function public.seed_default_categories()
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  return;
end;
$$;

create or replace function public.seed_default_tags()
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  return;
end;
$$;

-- F. RLS các bảng public
drop policy owner_all on public.places;
drop policy owner_all on public.tags;
drop policy owner_all on public.place_tags;
drop policy owner_all on public.photos;
drop policy owner_all on public.visits;
drop policy owner_all on public.categories;
drop policy owner_all on public.place_categories;
drop policy owner_all on public.swipe_events;

-- F.1 places
create policy places_select on public.places
  for select
  to authenticated
  using (
    review_status = 'approved'
    or user_id = (select auth.uid())
    or (select public.has_role('manager'))
  );

create policy places_insert on public.places
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy places_update on public.places
  for update
  to authenticated
  using (
    (select public.has_role('manager'))
    or (user_id = (select auth.uid()) and review_status <> 'approved')
  )
  with check (
    (select public.has_role('manager'))
    or (user_id = (select auth.uid()) and review_status <> 'approved')
  );

create policy places_delete on public.places
  for delete
  to authenticated
  using (
    (select public.has_role('manager'))
    or (user_id = (select auth.uid()) and review_status <> 'approved')
  );

-- F.2 place_user_state
create policy place_user_state_own on public.place_user_state
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.can_view_place(place_id));

-- F.3 categories, tags: ai cũng đọc được, chỉ admin ghi (P13)
create policy categories_select on public.categories
  for select
  to authenticated
  using (true);

create policy categories_insert on public.categories
  for insert
  to authenticated
  with check ((select public.has_role('admin')));

create policy categories_update on public.categories
  for update
  to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));

create policy categories_delete on public.categories
  for delete
  to authenticated
  using ((select public.has_role('admin')));

create policy tags_select on public.tags
  for select
  to authenticated
  using (true);

create policy tags_insert on public.tags
  for insert
  to authenticated
  with check ((select public.has_role('admin')));

create policy tags_update on public.tags
  for update
  to authenticated
  using ((select public.has_role('admin')))
  with check ((select public.has_role('admin')));

create policy tags_delete on public.tags
  for delete
  to authenticated
  using ((select public.has_role('admin')));

-- F.4 place_categories, place_tags (không có policy update: app không sửa dòng nối)
create policy place_categories_select on public.place_categories
  for select
  to authenticated
  using (public.can_view_place(place_id));

create policy place_categories_insert on public.place_categories
  for insert
  to authenticated
  with check (public.can_edit_place(place_id));

create policy place_categories_delete on public.place_categories
  for delete
  to authenticated
  using (public.can_edit_place(place_id));

create policy place_tags_select on public.place_tags
  for select
  to authenticated
  using (public.can_view_place(place_id));

create policy place_tags_insert on public.place_tags
  for insert
  to authenticated
  with check (public.can_edit_place(place_id));

create policy place_tags_delete on public.place_tags
  for delete
  to authenticated
  using (public.can_edit_place(place_id));

-- F.5 photos (P14)
create policy photos_select on public.photos
  for select
  to authenticated
  using (public.can_view_place(place_id));

create policy photos_insert on public.photos
  for insert
  to authenticated
  with check (user_id = (select auth.uid()) and public.can_edit_place(place_id));

create policy photos_update on public.photos
  for update
  to authenticated
  using (public.can_edit_place(place_id))
  with check (public.can_edit_place(place_id));

create policy photos_delete on public.photos
  for delete
  to authenticated
  using (public.can_edit_place(place_id));

-- F.6 visits, swipe_events: dòng của chính mình, cho quán mình thấy (P15)
create policy visits_own on public.visits
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.can_view_place(place_id));

create policy swipe_events_own on public.swipe_events
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.can_view_place(place_id));

-- G. Storage (P14). Hàm list_orphan_photo_paths (P33) không đổi.
drop policy place_photos_select_own on storage.objects;
drop policy place_photos_insert_own on storage.objects;
drop policy place_photos_delete_own on storage.objects;

-- Xem: file trong thư mục của mình, hoặc file đang là ảnh của quán mình thấy.
create policy place_photos_select on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'place-photos'
    and (
      (storage.foldername(objects.name))[1] = (select auth.uid())::text
      or exists (
        select 1 from public.photos ph
        where ph.storage_path = objects.name
          and public.can_view_place(ph.place_id)
      )
    )
  );

-- Tải lên: chỉ vào thư mục của mình và chỉ cho quán mình sửa được.
create policy place_photos_insert on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'place-photos'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.places p
      where p.id::text = (storage.foldername(objects.name))[2]
        and public.can_edit_place(p.id)
    )
  );

-- Xoá: file trong thư mục của mình, hoặc manager/admin xoá file đang có dòng photos
-- (web xoá file TRƯỚC rồi mới xoá dòng photos).
create policy place_photos_delete on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'place-photos'
    and (
      (storage.foldername(objects.name))[1] = (select auth.uid())::text
      or (
        (select public.has_role('manager'))
        and exists (select 1 from public.photos ph where ph.storage_path = objects.name)
      )
    )
  );

commit;
