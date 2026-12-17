-- WhereToGo — duyệt quán, phiên bản quán, đề xuất sửa/xoá, xoá mềm, nhật ký thao tác
-- Đợt 2b tự host (docs/PLAN-SELFHOST-2B.md mục 2.1). Chỉ THÊM và nới quyền: web 0.4.0 vẫn chạy được.
-- Chạy đúng MỘT lần trong SQL Editor, SAU "PHẦN TRƯỚC" của supabase/checks/20261215000100_verify.sql.
-- Chạy lại sẽ báo lỗi ở bước A (cột đã có) và không đổi gì.
-- Mọi hàm và policy có truy vấn con đều ghi rõ tên bảng hoặc bí danh cho mọi cột (bài học P30).
-- Câu trong nhật ký theo mục 2.2 của kế hoạch.

begin;

-- A. Cột mới của places (không nằm trong trigger places_set_updated_at)
alter table public.places
  add column review_note text check (char_length(review_note) <= 1000),
  add column deleted_at timestamptz,
  add column deleted_by uuid references auth.users(id) on delete set null;

-- B. Nhật ký: chỉ được thêm, giữ mãi, chỉ admin đọc (P12)
create table public.audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor_id uuid,
  actor_name text not null,
  action text not null check (action in (
    'place_create', 'place_update', 'place_delete', 'place_undelete',
    'place_approve', 'place_reject', 'place_resubmit',
    'proposal_submit', 'proposal_withdraw', 'proposal_approve', 'proposal_reject',
    'version_restore', 'role_change',
    'category_create', 'category_update', 'category_delete',
    'tag_create', 'tag_update', 'tag_delete'
  )),
  place_id uuid,
  target_user_id uuid,
  proposal_id uuid,
  version_id uuid,
  summary text not null,
  details jsonb not null default '{}'
);

create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_place_idx on public.audit_log (place_id);

-- Chặn sửa, xoá, truncate với mọi vai trò, kể cả postgres.
create or replace function public.prevent_audit_log_change()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'audit_log_append_only' using errcode = '42501';
end;
$$;

create trigger audit_log_no_update_delete
  before update or delete on public.audit_log
  for each row
  execute function public.prevent_audit_log_change();

create trigger audit_log_no_truncate
  before truncate on public.audit_log
  for each statement
  execute function public.prevent_audit_log_change();

alter table public.audit_log enable row level security;

create policy audit_log_select on public.audit_log
  for select
  to authenticated
  using ((select public.has_role('admin')));

revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated, service_role;

-- Tên người cho nhật ký (P13): full_name, rồi name, rồi email, rồi id; không có người là 'Hệ thống'.
create or replace function public.audit_user_label(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_user_id is null then 'Hệ thống'
    else coalesce(
      (select coalesce(
                nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
                nullif(trim(u.raw_user_meta_data->>'name'), ''),
                u.email,
                u.id::text)
       from auth.users u
       where u.id = p_user_id),
      p_user_id::text)
  end;
$$;

-- Thêm một dòng nhật ký; người làm là người đang đăng nhập.
create or replace function public.write_audit_log(
  p_action text,
  p_summary text,
  p_place_id uuid,
  p_target_user_id uuid,
  p_proposal_id uuid,
  p_version_id uuid,
  p_details jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_log (
    actor_id, actor_name, action, place_id, target_user_id, proposal_id, version_id, summary, details
  )
  values (
    auth.uid(), public.audit_user_label(auth.uid()), p_action, p_place_id, p_target_user_id,
    p_proposal_id, p_version_id, p_summary, coalesce(p_details, '{}'::jsonb)
  );
end;
$$;

revoke execute on function public.prevent_audit_log_change() from public, anon, authenticated;
revoke execute on function public.audit_user_label(uuid) from public, anon, authenticated;
revoke execute on function public.write_audit_log(text, text, uuid, uuid, uuid, uuid, jsonb)
  from public, anon, authenticated;

-- C. Phiên bản quán: ảnh chụp đầy đủ dạng P3 (P4)
create table public.place_versions (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  version_no integer not null check (version_no >= 1),
  snapshot jsonb not null,
  reason text not null check (reason in ('migration', 'create', 'update', 'proposal', 'restore')),
  proposal_id uuid,
  restored_from uuid references public.place_versions(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (place_id, version_no)
);

alter table public.place_versions enable row level security;

create policy place_versions_select on public.place_versions
  for select
  to authenticated
  using ((select public.has_role('manager')));

revoke all on public.place_versions from anon, authenticated;
grant select on public.place_versions to authenticated, service_role;

-- D. Đề xuất sửa/xoá quán chung (P10)
create table public.place_proposals (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references public.places(id) on delete cascade,
  kind text not null check (kind in ('edit', 'delete')),
  payload jsonb,
  base_version_no integer not null,
  note text check (char_length(note) <= 1000),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  decision_note text check (char_length(decision_note) <= 1000),
  check ((kind = 'edit') = (payload is not null))
);

create unique index place_proposals_one_pending_uidx
  on public.place_proposals (place_id, created_by, kind)
  where status = 'pending';
create index place_proposals_status_idx on public.place_proposals (status, created_at);
create index place_proposals_place_idx on public.place_proposals (place_id);

alter table public.place_versions
  add constraint place_versions_proposal_id_fkey
  foreign key (proposal_id) references public.place_proposals(id) on delete set null;

alter table public.place_proposals enable row level security;

create policy place_proposals_select on public.place_proposals
  for select
  to authenticated
  using (created_by = (select auth.uid()) or (select public.has_role('manager')));

revoke all on public.place_proposals from anon, authenticated;
grant select on public.place_proposals to authenticated, service_role;

-- E. Hàm nội bộ cho dữ liệu quán (app không gọi được)

-- Ảnh chụp đầy đủ một quán, dạng P3: 10 trường chung + category_ids + tag_ids + photos.
create or replace function public.place_snapshot(p_place_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'name', p.name,
    'address', p.address,
    'latitude', p.latitude,
    'longitude', p.longitude,
    'google_maps_url', p.google_maps_url,
    'google_place_ref', p.google_place_ref,
    'price_min_vnd', p.price_min_vnd,
    'price_max_vnd', p.price_max_vnd,
    'opening_hours', p.opening_hours,
    'story', p.story,
    'category_ids', coalesce(
      (select jsonb_agg(pc.category_id order by pc.category_id)
       from public.place_categories pc
       where pc.place_id = p.id),
      '[]'::jsonb),
    'tag_ids', coalesce(
      (select jsonb_agg(pt.tag_id order by pt.tag_id)
       from public.place_tags pt
       where pt.place_id = p.id),
      '[]'::jsonb),
    'photos', coalesce(
      (select jsonb_agg(
                jsonb_build_object(
                  'id', ph.id,
                  'storage_path', ph.storage_path,
                  'mime_type', ph.mime_type,
                  'width', ph.width,
                  'height', ph.height,
                  'size_bytes', ph.size_bytes)
                order by ph.position, ph.created_at, ph.id)
       from public.photos ph
       where ph.place_id = p.id),
      '[]'::jsonb)
  )
  from public.places p
  where p.id = p_place_id;
$$;

-- Kiểm payload app gửi lên và chuẩn hoá danh sách ảnh (mục 2.1 E.2):
-- ảnh đã có của quán lấy dữ liệu từ dòng photos; ảnh mới phải nằm trong thư mục của người gọi
-- cho đúng quán này và file phải có trên Storage.
create or replace function public.prepare_place_payload(p_place_id uuid, p_payload jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_photos jsonb := '[]'::jsonb;
  v_photo jsonb;
  v_photo_id uuid;
  v_existing jsonb;
begin
  if jsonb_typeof(p_payload) is distinct from 'object'
    or jsonb_typeof(p_payload->'category_ids') is distinct from 'array'
    or jsonb_typeof(p_payload->'tag_ids') is distinct from 'array'
    or jsonb_typeof(p_payload->'photos') is distinct from 'array' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;

  if jsonb_array_length(p_payload->'photos') > 20 then
    raise exception 'too_many_photos' using errcode = '22023';
  end if;

  if (select count(distinct e.value->>'id')
      from jsonb_array_elements(p_payload->'photos') as e(value))
     <> jsonb_array_length(p_payload->'photos') then
    raise exception 'invalid_photo' using errcode = '22023';
  end if;

  for v_photo in
    select e.value from jsonb_array_elements(p_payload->'photos') as e(value)
  loop
    v_photo_id := (v_photo->>'id')::uuid;
    v_existing := null;

    select jsonb_build_object(
             'id', ph.id,
             'storage_path', ph.storage_path,
             'mime_type', ph.mime_type,
             'width', ph.width,
             'height', ph.height,
             'size_bytes', ph.size_bytes)
      into v_existing
    from public.photos ph
    where ph.id = v_photo_id
      and ph.place_id = p_place_id;

    if v_existing is not null then
      v_photos := v_photos || jsonb_build_array(v_existing);
    elsif (v_photo->>'storage_path')
            ~ ('^' || auth.uid()::text || '/' || p_place_id::text || '/' || v_photo_id::text
               || '\.(jpg|png|webp)$')
      and exists (
        select 1
        from storage.objects o
        where o.bucket_id = 'place-photos'
          and o.name = v_photo->>'storage_path'
      ) then
      v_photos := v_photos || jsonb_build_array(jsonb_build_object(
        'id', v_photo_id,
        'storage_path', v_photo->>'storage_path',
        'mime_type', v_photo->>'mime_type',
        'width', (v_photo->>'width')::integer,
        'height', (v_photo->>'height')::integer,
        'size_bytes', (v_photo->>'size_bytes')::bigint));
    else
      raise exception 'invalid_photo' using errcode = '22023';
    end if;
  end loop;

  return jsonb_set(p_payload, '{photos}', v_photos);
end;
$$;

-- Áp payload đã kiểm (hoặc ảnh chụp của phiên bản) vào quán (mục 2.1 E.3).
-- Gỡ ảnh chỉ xoá dòng photos, file giữ lại (P5). Ảnh mất file hoặc nhóm/nhãn đã xoá thì bỏ qua.
create or replace function public.apply_place_payload(p_place_id uuid, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_category_ids uuid[];
  v_tag_ids uuid[];
  v_photo record;
begin
  update public.places p
  set name = p_payload->>'name',
      address = p_payload->>'address',
      latitude = (p_payload->>'latitude')::double precision,
      longitude = (p_payload->>'longitude')::double precision,
      google_maps_url = p_payload->>'google_maps_url',
      google_place_ref = p_payload->>'google_place_ref',
      price_min_vnd = (p_payload->>'price_min_vnd')::integer,
      price_max_vnd = (p_payload->>'price_max_vnd')::integer,
      opening_hours = nullif(p_payload->'opening_hours', 'null'::jsonb),
      story = p_payload->>'story'
  where p.id = p_place_id;

  -- Nhóm
  select coalesce(array_agg(e.value::uuid), '{}')
    into v_category_ids
  from jsonb_array_elements_text(p_payload->'category_ids') as e(value);

  delete from public.place_categories pc
  where pc.place_id = p_place_id
    and pc.category_id <> all (v_category_ids);

  insert into public.place_categories (place_id, category_id)
  select p_place_id, c.id
  from public.categories c
  where c.id = any (v_category_ids)
  on conflict do nothing;

  -- Nhãn
  select coalesce(array_agg(e.value::uuid), '{}')
    into v_tag_ids
  from jsonb_array_elements_text(p_payload->'tag_ids') as e(value);

  delete from public.place_tags pt
  where pt.place_id = p_place_id
    and pt.tag_id <> all (v_tag_ids);

  insert into public.place_tags (place_id, tag_id)
  select p_place_id, t.id
  from public.tags t
  where t.id = any (v_tag_ids)
  on conflict do nothing;

  -- Ảnh
  delete from public.photos ph
  where ph.place_id = p_place_id
    and not exists (
      select 1
      from jsonb_array_elements(p_payload->'photos') as e(value)
      where (e.value->>'id')::uuid = ph.id
    );

  for v_photo in
    select e.value as photo, e.ordinality - 1 as photo_position
    from jsonb_array_elements(p_payload->'photos') with ordinality as e(value, ordinality)
  loop
    if exists (
      select 1
      from public.photos ph
      where ph.id = (v_photo.photo->>'id')::uuid
        and ph.place_id = p_place_id
    ) then
      update public.photos ph
      set position = v_photo.photo_position
      where ph.id = (v_photo.photo->>'id')::uuid;
    elsif (v_photo.photo->>'storage_path')
            ~ ('^[0-9a-f-]{36}/' || p_place_id::text || '/' || (v_photo.photo->>'id')
               || '\.(jpg|png|webp)$')
      and exists (
        select 1
        from storage.objects o
        where o.bucket_id = 'place-photos'
          and o.name = v_photo.photo->>'storage_path'
      ) then
      insert into public.photos (
        id, place_id, user_id, storage_path, mime_type, width, height, size_bytes, position
      )
      values (
        (v_photo.photo->>'id')::uuid,
        p_place_id,
        split_part(v_photo.photo->>'storage_path', '/', 1)::uuid,
        v_photo.photo->>'storage_path',
        v_photo.photo->>'mime_type',
        (v_photo.photo->>'width')::integer,
        (v_photo.photo->>'height')::integer,
        (v_photo.photo->>'size_bytes')::bigint,
        v_photo.photo_position
      );
    end if;
  end loop;
end;
$$;

-- Ghi một phiên bản mới của quán: số thứ tự = lớn nhất + 1; trả dòng vừa chèn.
create or replace function public.record_place_version(
  p_place_id uuid,
  p_reason text,
  p_proposal_id uuid,
  p_restored_from uuid
)
returns public.place_versions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_version public.place_versions;
begin
  insert into public.place_versions (
    place_id, version_no, snapshot, reason, proposal_id, restored_from, created_by
  )
  select p_place_id,
         coalesce(
           (select max(v.version_no) from public.place_versions v where v.place_id = p_place_id),
           0) + 1,
         public.place_snapshot(p_place_id),
         p_reason,
         p_proposal_id,
         p_restored_from,
         auth.uid()
  returning * into v_version;
  return v_version;
end;
$$;

revoke execute on function public.place_snapshot(uuid) from public, anon, authenticated;
revoke execute on function public.prepare_place_payload(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.apply_place_payload(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.record_place_version(uuid, text, uuid, uuid)
  from public, anon, authenticated;

-- F. Đổi hàm và policy có sẵn, thêm 2 hàm hỗ trợ

-- F.1 Manager/admin thấy mọi quán (kể cả đã xoá); người khác không thấy quán đã xoá (P8).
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
      and (
        public.has_role('manager')
        or (p.deleted_at is null and (p.review_status = 'approved' or p.user_id = auth.uid()))
      )
  );
$$;

-- F.2 Không ai sửa được quán đã xoá (khôi phục trước).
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
      and p.deleted_at is null
      and (public.has_role('manager') or (p.user_id = auth.uid() and p.review_status <> 'approved'))
  );
$$;

-- F.3
drop policy places_select on public.places;

create policy places_select on public.places
  for select
  to authenticated
  using (
    (select public.has_role('manager'))
    or (deleted_at is null and (review_status = 'approved' or user_id = (select auth.uid())))
  );

-- F.4 Được tải ảnh vào thư mục của quán này không (P7): quán chưa có (đang tạo mới),
-- hoặc mình thấy quán và quán chưa bị xoá.
create or replace function public.can_upload_place_photo(p_place_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_place_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and (
      not exists (select 1 from public.places p where p.id::text = p_place_id)
      or exists (
        select 1 from public.places p
        where p.id::text = p_place_id
          and p.deleted_at is null
          and public.can_view_place(p.id)
      )
    );
$$;

-- F.5 File ảnh "đang dùng" (P6): có dòng photos, nằm trong ảnh chụp của một phiên bản,
-- hoặc nằm trong một đề xuất sửa đang chờ.
create or replace function public.photo_path_in_use(p_path text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.photos ph where ph.storage_path = p_path)
    or exists (
      select 1
      from public.place_versions v
      cross join lateral jsonb_array_elements(v.snapshot->'photos') as e(value)
      where e.value->>'storage_path' = p_path
    )
    or exists (
      select 1
      from public.place_proposals pr
      cross join lateral jsonb_array_elements(pr.payload->'photos') as e(value)
      where pr.status = 'pending'
        and pr.kind = 'edit'
        and e.value->>'storage_path' = p_path
    );
$$;

-- F.6
revoke execute on function public.can_upload_place_photo(text) from public, anon;
revoke execute on function public.photo_path_in_use(text) from public, anon;
grant execute on function public.can_upload_place_photo(text) to authenticated;
grant execute on function public.photo_path_in_use(text) to authenticated;

-- F.7 File mồ côi (P6): trong thư mục của mình, tạo hơn 1 giờ trước, không đang dùng.
-- security definer: thấy mọi dòng photos, phiên bản, đề xuất (kể cả khi vai trò bị hạ).
create or replace function public.list_orphan_photo_paths()
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(orphan.name order by orphan.created_at), '{}')
  from (
    select o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'place-photos'
      and (storage.foldername(o.name))[1] = (select auth.uid())::text
      and o.created_at < now() - interval '1 hour'
      and not public.photo_path_in_use(o.name)
    order by o.created_at
    limit 100
  ) as orphan;
$$;

-- F.8 Storage
drop policy place_photos_select on storage.objects;
drop policy place_photos_insert on storage.objects;
drop policy place_photos_delete on storage.objects;

-- Xem: file trong thư mục của mình, manager/admin xem mọi file, hoặc file đang là ảnh của quán mình thấy.
create policy place_photos_select on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'place-photos'
    and (
      (storage.foldername(objects.name))[1] = (select auth.uid())::text
      or (select public.has_role('manager'))
      or exists (
        select 1 from public.photos ph
        where ph.storage_path = objects.name
          and public.can_view_place(ph.place_id)
      )
    )
  );

-- Tải lên: chỉ vào thư mục của mình, cho quán chưa có hoặc quán mình thấy và chưa bị xoá (P7).
create policy place_photos_insert on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'place-photos'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and public.can_upload_place_photo((storage.foldername(objects.name))[2])
  );

-- Xoá: chỉ file trong thư mục của mình mà không đang dùng (P6).
create policy place_photos_delete on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'place-photos'
    and (storage.foldername(objects.name))[1] = (select auth.uid())::text
    and not public.photo_path_in_use(objects.name)
  );

-- G. Hàm cho app (mục 2.1 G). Thứ tự kiểm: đăng nhập → vai trò → khoá → tồn tại → đã xoá →
-- quyền theo dòng → trạng thái.

-- G.1 Tạo quán: phiên bản 'create' + nhật ký place_create.
create or replace function public.create_place(p_place_id uuid, p_payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payload jsonb;
  v_place public.places;
  v_version public.place_versions;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  v_payload := public.prepare_place_payload(p_place_id, p_payload);

  -- Người tạo do mặc định auth.uid(), trạng thái duyệt do trigger places_set_review_status.
  insert into public.places (id, name)
  values (p_place_id, v_payload->>'name');

  perform public.apply_place_payload(p_place_id, v_payload);
  v_version := public.record_place_version(p_place_id, 'create', null, null);

  select * into v_place from public.places p where p.id = p_place_id;

  perform public.write_audit_log(
    'place_create',
    public.audit_user_label(auth.uid()) || ' thêm quán ' || v_place.name
      || case when v_place.review_status = 'pending' then ' (chờ duyệt)' else '' end,
    p_place_id, null, null, v_version.id,
    jsonb_build_object('place_name', v_place.name, 'review_status', v_place.review_status));

  return p_place_id;
end;
$$;

-- G.2 Sửa quán: phiên bản 'update' + nhật ký place_update.
create or replace function public.update_place(p_place_id uuid, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place public.places;
  v_payload jsonb;
  v_version public.place_versions;
  v_new_name text;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_place from public.places p where p.id = p_place_id for update;
  if not found then
    raise exception 'place_not_found' using errcode = 'P0002';
  end if;
  if v_place.deleted_at is not null then
    raise exception 'place_deleted' using errcode = '55000';
  end if;
  if not public.can_edit_place(p_place_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  v_payload := public.prepare_place_payload(p_place_id, p_payload);
  perform public.apply_place_payload(p_place_id, v_payload);
  v_version := public.record_place_version(p_place_id, 'update', null, null);
  v_new_name := v_payload->>'name';

  perform public.write_audit_log(
    'place_update',
    public.audit_user_label(auth.uid()) || ' sửa quán ' || v_place.name
      || case when v_new_name is distinct from v_place.name
           then ' (đổi tên thành ' || v_new_name || ')' else '' end,
    p_place_id, null, null, v_version.id,
    jsonb_build_object(
      'place_name', v_place.name, 'new_name', v_new_name, 'version_no', v_version.version_no));
end;
$$;

-- G.3 Xoá mềm (P8).
create or replace function public.delete_place(p_place_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place public.places;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_place from public.places p where p.id = p_place_id for update;
  if not found then
    raise exception 'place_not_found' using errcode = 'P0002';
  end if;
  if v_place.deleted_at is not null then
    raise exception 'place_deleted' using errcode = '55000';
  end if;
  if not public.can_edit_place(p_place_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  update public.places p
  set deleted_at = now(),
      deleted_by = auth.uid()
  where p.id = p_place_id;

  perform public.write_audit_log(
    'place_delete',
    public.audit_user_label(auth.uid()) || ' xoá quán ' || v_place.name,
    p_place_id, null, null, null,
    jsonb_build_object('place_name', v_place.name));
end;
$$;

-- G.4 Khôi phục quán đã xoá (manager/admin).
create or replace function public.undelete_place(p_place_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place public.places;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not public.has_role('manager') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_place from public.places p where p.id = p_place_id for update;
  if not found then
    raise exception 'place_not_found' using errcode = 'P0002';
  end if;
  if v_place.deleted_at is null then
    raise exception 'place_not_deleted' using errcode = '55000';
  end if;

  update public.places p
  set deleted_at = null,
      deleted_by = null
  where p.id = p_place_id;

  perform public.write_audit_log(
    'place_undelete',
    public.audit_user_label(auth.uid()) || ' khôi phục quán đã xoá ' || v_place.name,
    p_place_id, null, null, null,
    jsonb_build_object('place_name', v_place.name));
end;
$$;

-- G.5 Duyệt quán mới (P9).
create or replace function public.approve_place(p_place_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place public.places;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not public.has_role('manager') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_place from public.places p where p.id = p_place_id for update;
  if not found then
    raise exception 'place_not_found' using errcode = 'P0002';
  end if;
  if v_place.deleted_at is not null then
    raise exception 'place_deleted' using errcode = '55000';
  end if;
  if v_place.review_status <> 'pending' then
    raise exception 'place_not_pending' using errcode = '55000';
  end if;

  update public.places p
  set review_status = 'approved',
      review_note = null
  where p.id = p_place_id;

  perform public.write_audit_log(
    'place_approve',
    public.audit_user_label(auth.uid()) || ' duyệt quán ' || v_place.name
      || ' của ' || public.audit_user_label(v_place.user_id),
    p_place_id, v_place.user_id, null, null,
    jsonb_build_object('place_name', v_place.name));
end;
$$;

-- G.6 Từ chối quán mới, lý do không bắt buộc (P9).
create or replace function public.reject_place(p_place_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place public.places;
  v_note text := nullif(trim(p_note), '');
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not public.has_role('manager') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_place from public.places p where p.id = p_place_id for update;
  if not found then
    raise exception 'place_not_found' using errcode = 'P0002';
  end if;
  if v_place.deleted_at is not null then
    raise exception 'place_deleted' using errcode = '55000';
  end if;
  if v_place.review_status <> 'pending' then
    raise exception 'place_not_pending' using errcode = '55000';
  end if;

  update public.places p
  set review_status = 'rejected',
      review_note = v_note
  where p.id = p_place_id;

  perform public.write_audit_log(
    'place_reject',
    public.audit_user_label(auth.uid()) || ' từ chối quán ' || v_place.name
      || ' của ' || public.audit_user_label(v_place.user_id)
      || case when v_note is not null then ': ' || v_note else '' end,
    p_place_id, v_place.user_id, null, null,
    jsonb_build_object('place_name', v_place.name, 'note', v_note));
end;
$$;

-- G.7 Người tạo gửi duyệt lại quán bị từ chối (P9).
create or replace function public.resubmit_place(p_place_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place public.places;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_place from public.places p where p.id = p_place_id for update;
  if not found then
    raise exception 'place_not_found' using errcode = 'P0002';
  end if;
  if v_place.deleted_at is not null then
    raise exception 'place_deleted' using errcode = '55000';
  end if;
  if v_place.user_id <> auth.uid() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if v_place.review_status <> 'rejected' then
    raise exception 'place_not_rejected' using errcode = '55000';
  end if;

  update public.places p
  set review_status = 'pending',
      review_note = null
  where p.id = p_place_id;

  perform public.write_audit_log(
    'place_resubmit',
    public.audit_user_label(auth.uid()) || ' gửi duyệt lại quán ' || v_place.name,
    p_place_id, null, null, null,
    jsonb_build_object('place_name', v_place.name));
end;
$$;

-- G.8 Đề xuất sửa quán chung (P10).
create or replace function public.submit_edit_proposal(p_place_id uuid, p_payload jsonb, p_note text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place public.places;
  v_payload jsonb;
  v_note text := nullif(trim(p_note), '');
  v_proposal_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_place from public.places p where p.id = p_place_id for update;
  if not found then
    raise exception 'place_not_found' using errcode = 'P0002';
  end if;
  if v_place.deleted_at is not null then
    raise exception 'place_deleted' using errcode = '55000';
  end if;
  if v_place.review_status <> 'approved' then
    raise exception 'place_not_approved' using errcode = '55000';
  end if;

  v_payload := public.prepare_place_payload(p_place_id, p_payload);

  insert into public.place_proposals (place_id, kind, payload, base_version_no, note)
  values (
    p_place_id,
    'edit',
    v_payload,
    coalesce(
      (select max(v.version_no) from public.place_versions v where v.place_id = p_place_id), 0),
    v_note
  )
  returning id into v_proposal_id;

  perform public.write_audit_log(
    'proposal_submit',
    public.audit_user_label(auth.uid()) || ' đề xuất sửa quán ' || v_place.name,
    p_place_id, null, v_proposal_id, null,
    jsonb_build_object('place_name', v_place.name, 'kind', 'edit', 'note', v_note));

  return v_proposal_id;
end;
$$;

-- G.9 Đề xuất xoá quán chung (P10).
create or replace function public.submit_delete_proposal(p_place_id uuid, p_note text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place public.places;
  v_note text := nullif(trim(p_note), '');
  v_proposal_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_place from public.places p where p.id = p_place_id for update;
  if not found then
    raise exception 'place_not_found' using errcode = 'P0002';
  end if;
  if v_place.deleted_at is not null then
    raise exception 'place_deleted' using errcode = '55000';
  end if;
  if v_place.review_status <> 'approved' then
    raise exception 'place_not_approved' using errcode = '55000';
  end if;

  insert into public.place_proposals (place_id, kind, payload, base_version_no, note)
  values (
    p_place_id,
    'delete',
    null,
    coalesce(
      (select max(v.version_no) from public.place_versions v where v.place_id = p_place_id), 0),
    v_note
  )
  returning id into v_proposal_id;

  perform public.write_audit_log(
    'proposal_submit',
    public.audit_user_label(auth.uid()) || ' đề xuất xoá quán ' || v_place.name,
    p_place_id, null, v_proposal_id, null,
    jsonb_build_object('place_name', v_place.name, 'kind', 'delete', 'note', v_note));

  return v_proposal_id;
end;
$$;

-- G.10 Người gửi rút đề xuất đang chờ.
create or replace function public.withdraw_proposal(p_proposal_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_proposal public.place_proposals;
  v_place_name text;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_proposal from public.place_proposals pr where pr.id = p_proposal_id for update;
  if not found then
    raise exception 'proposal_not_found' using errcode = 'P0002';
  end if;
  if v_proposal.created_by <> auth.uid() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if v_proposal.status <> 'pending' then
    raise exception 'proposal_not_pending' using errcode = '55000';
  end if;

  update public.place_proposals pr
  set status = 'withdrawn',
      decided_by = auth.uid(),
      decided_at = now()
  where pr.id = p_proposal_id;

  select p.name into v_place_name from public.places p where p.id = v_proposal.place_id;

  perform public.write_audit_log(
    'proposal_withdraw',
    public.audit_user_label(auth.uid()) || ' rút đề xuất '
      || case when v_proposal.kind = 'edit' then 'sửa' else 'xoá' end
      || ' quán ' || v_place_name,
    v_proposal.place_id, null, p_proposal_id, null,
    jsonb_build_object('place_name', v_place_name, 'kind', v_proposal.kind));
end;
$$;

-- G.11 Duyệt đề xuất: sửa = áp payload + phiên bản 'proposal'; xoá = xoá mềm (P10).
create or replace function public.approve_proposal(p_proposal_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_proposal public.place_proposals;
  v_place public.places;
  v_version public.place_versions;
  v_new_name text;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not public.has_role('manager') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_proposal from public.place_proposals pr where pr.id = p_proposal_id for update;
  if not found then
    raise exception 'proposal_not_found' using errcode = 'P0002';
  end if;
  if v_proposal.status <> 'pending' then
    raise exception 'proposal_not_pending' using errcode = '55000';
  end if;

  select * into v_place from public.places p where p.id = v_proposal.place_id for update;
  if v_place.deleted_at is not null then
    raise exception 'place_deleted' using errcode = '55000';
  end if;

  if v_proposal.kind = 'edit' then
    perform public.apply_place_payload(v_proposal.place_id, v_proposal.payload);
    v_version := public.record_place_version(v_proposal.place_id, 'proposal', p_proposal_id, null);
    v_new_name := v_proposal.payload->>'name';
  else
    update public.places p
    set deleted_at = now(),
        deleted_by = auth.uid()
    where p.id = v_proposal.place_id;
  end if;

  update public.place_proposals pr
  set status = 'approved',
      decided_by = auth.uid(),
      decided_at = now()
  where pr.id = p_proposal_id;

  perform public.write_audit_log(
    'proposal_approve',
    public.audit_user_label(auth.uid()) || ' duyệt đề xuất '
      || case when v_proposal.kind = 'edit' then 'sửa' else 'xoá' end
      || ' quán ' || v_place.name || ' của ' || public.audit_user_label(v_proposal.created_by)
      || case when v_proposal.kind = 'edit' and v_new_name is distinct from v_place.name
           then ' (đổi tên thành ' || v_new_name || ')' else '' end,
    v_proposal.place_id, v_proposal.created_by, p_proposal_id, v_version.id,
    jsonb_build_object(
      'place_name', v_place.name,
      'kind', v_proposal.kind,
      'base_version_no', v_proposal.base_version_no)
      || case when v_proposal.kind = 'edit'
           then jsonb_build_object('version_no', v_version.version_no) else '{}'::jsonb end);
end;
$$;

-- G.12 Từ chối đề xuất, lý do không bắt buộc (P10). Quán đã xoá vẫn từ chối được.
create or replace function public.reject_proposal(p_proposal_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_proposal public.place_proposals;
  v_note text := nullif(trim(p_note), '');
  v_place_name text;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not public.has_role('manager') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_proposal from public.place_proposals pr where pr.id = p_proposal_id for update;
  if not found then
    raise exception 'proposal_not_found' using errcode = 'P0002';
  end if;
  if v_proposal.status <> 'pending' then
    raise exception 'proposal_not_pending' using errcode = '55000';
  end if;

  update public.place_proposals pr
  set status = 'rejected',
      decision_note = v_note,
      decided_by = auth.uid(),
      decided_at = now()
  where pr.id = p_proposal_id;

  select p.name into v_place_name from public.places p where p.id = v_proposal.place_id;

  perform public.write_audit_log(
    'proposal_reject',
    public.audit_user_label(auth.uid()) || ' từ chối đề xuất '
      || case when v_proposal.kind = 'edit' then 'sửa' else 'xoá' end
      || ' quán ' || v_place_name || ' của ' || public.audit_user_label(v_proposal.created_by)
      || case when v_note is not null then ': ' || v_note else '' end,
    v_proposal.place_id, v_proposal.created_by, p_proposal_id, null,
    jsonb_build_object('place_name', v_place_name, 'kind', v_proposal.kind, 'note', v_note));
end;
$$;

-- G.13 Khôi phục quán về một phiên bản cũ: phiên bản mới lý do 'restore'.
create or replace function public.restore_place_version(p_version_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source public.place_versions;
  v_place public.places;
  v_version public.place_versions;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not public.has_role('manager') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  select * into v_source from public.place_versions v where v.id = p_version_id;
  if not found then
    raise exception 'version_not_found' using errcode = 'P0002';
  end if;

  select * into v_place from public.places p where p.id = v_source.place_id for update;
  if v_place.deleted_at is not null then
    raise exception 'place_deleted' using errcode = '55000';
  end if;

  perform public.apply_place_payload(v_source.place_id, v_source.snapshot);
  v_version := public.record_place_version(v_source.place_id, 'restore', null, p_version_id);

  perform public.write_audit_log(
    'version_restore',
    public.audit_user_label(auth.uid()) || ' khôi phục quán ' || v_place.name
      || ' về phiên bản ' || v_source.version_no,
    v_source.place_id, null, null, v_version.id,
    jsonb_build_object(
      'place_name', v_place.name,
      'from_version_no', v_source.version_no,
      'version_no', v_version.version_no));
end;
$$;

-- G.14 Đổi vai trò (P11): chỉ admin; tài khoản chủ do trigger 2a chặn (owner_role_locked).
create or replace function public.set_user_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old_role text;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not public.has_role('admin') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('user', 'manager', 'admin') then
    raise exception 'invalid_role' using errcode = '22023';
  end if;
  if not exists (select 1 from auth.users u where u.id = p_user_id) then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;

  v_old_role := coalesce(
    (select ur.role from public.user_roles ur where ur.user_id = p_user_id),
    'user');
  if v_old_role = p_role then
    return;
  end if;

  if p_role = 'user' then
    delete from public.user_roles ur where ur.user_id = p_user_id;
  else
    insert into public.user_roles (user_id, role)
    values (p_user_id, p_role)
    on conflict (user_id) do update set role = excluded.role;
  end if;

  perform public.write_audit_log(
    'role_change',
    public.audit_user_label(auth.uid()) || ' đổi vai trò của ' || public.audit_user_label(p_user_id)
      || ': '
      || case v_old_role when 'user' then 'Người dùng' when 'manager' then 'Quản lý'
           else 'Quản trị viên' end
      || ' → '
      || case p_role when 'user' then 'Người dùng' when 'manager' then 'Quản lý'
           else 'Quản trị viên' end,
    null, p_user_id, null, null,
    jsonb_build_object('old_role', v_old_role, 'new_role', p_role));
end;
$$;

revoke execute on function public.create_place(uuid, jsonb) from public, anon;
revoke execute on function public.update_place(uuid, jsonb) from public, anon;
revoke execute on function public.delete_place(uuid) from public, anon;
revoke execute on function public.undelete_place(uuid) from public, anon;
revoke execute on function public.approve_place(uuid) from public, anon;
revoke execute on function public.reject_place(uuid, text) from public, anon;
revoke execute on function public.resubmit_place(uuid) from public, anon;
revoke execute on function public.submit_edit_proposal(uuid, jsonb, text) from public, anon;
revoke execute on function public.submit_delete_proposal(uuid, text) from public, anon;
revoke execute on function public.withdraw_proposal(uuid) from public, anon;
revoke execute on function public.approve_proposal(uuid) from public, anon;
revoke execute on function public.reject_proposal(uuid, text) from public, anon;
revoke execute on function public.restore_place_version(uuid) from public, anon;
revoke execute on function public.set_user_role(uuid, text) from public, anon;

grant execute on function public.create_place(uuid, jsonb) to authenticated;
grant execute on function public.update_place(uuid, jsonb) to authenticated;
grant execute on function public.delete_place(uuid) to authenticated;
grant execute on function public.undelete_place(uuid) to authenticated;
grant execute on function public.approve_place(uuid) to authenticated;
grant execute on function public.reject_place(uuid, text) to authenticated;
grant execute on function public.resubmit_place(uuid) to authenticated;
grant execute on function public.submit_edit_proposal(uuid, jsonb, text) to authenticated;
grant execute on function public.submit_delete_proposal(uuid, text) to authenticated;
grant execute on function public.withdraw_proposal(uuid) to authenticated;
grant execute on function public.approve_proposal(uuid) to authenticated;
grant execute on function public.reject_proposal(uuid, text) to authenticated;
grant execute on function public.restore_place_version(uuid) to authenticated;
grant execute on function public.set_user_role(uuid, text) to authenticated;

-- H. Nhật ký nhóm, nhãn (P12)
create or replace function public.log_taxonomy_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text := case tg_table_name when 'categories' then 'category' else 'tag' end;
  v_noun text := case tg_table_name when 'categories' then 'nhóm' else 'nhãn' end;
  v_actor text := public.audit_user_label(auth.uid());
begin
  if tg_op = 'INSERT' then
    perform public.write_audit_log(
      v_prefix || '_create',
      v_actor || ' thêm ' || v_noun || ' ' || new.name,
      null, null, null, null,
      jsonb_build_object('new_name', new.name));
    return new;
  elsif tg_op = 'UPDATE' then
    perform public.write_audit_log(
      v_prefix || '_update',
      case when new.name is distinct from old.name
        then v_actor || ' đổi tên ' || v_noun || ' ' || old.name || ' thành ' || new.name
        else v_actor || ' sửa ' || v_noun || ' ' || new.name
      end,
      null, null, null, null,
      jsonb_build_object('old_name', old.name, 'new_name', new.name));
    return new;
  end if;

  perform public.write_audit_log(
    v_prefix || '_delete',
    v_actor || ' xoá ' || v_noun || ' ' || old.name,
    null, null, null, null,
    jsonb_build_object('old_name', old.name));
  return old;
end;
$$;

revoke execute on function public.log_taxonomy_change() from public, anon, authenticated;

create trigger categories_audit
  after insert or update or delete on public.categories
  for each row
  execute function public.log_taxonomy_change();

create trigger tags_audit
  after insert or update or delete on public.tags
  for each row
  execute function public.log_taxonomy_change();

-- I. Phiên bản 1 cho các quán hiện có (không ghi nhật ký)
insert into public.place_versions (place_id, version_no, snapshot, reason)
select p.id, 1, public.place_snapshot(p.id), 'migration'
from public.places p;

commit;
