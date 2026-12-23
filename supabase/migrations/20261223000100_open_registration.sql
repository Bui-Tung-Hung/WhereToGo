-- WhereToGo — chuẩn bị mở đăng ký cho người lạ: giới hạn, kiểm dữ liệu, chặn và xoá tài khoản, siết quyền
-- Đợt 2d tự host (docs/PLAN-SELFHOST-2D.md mục 2.1). Web 0.6.0 vẫn chạy được sau migration này.
-- Chạy đúng MỘT lần trong SQL Editor, SAU "PHẦN TRƯỚC" của supabase/checks/20261223000100_verify.sql.
-- Chạy lại sẽ báo lỗi ở bước C (index đã có) và không đổi gì.
-- Mọi hàm đều ghi rõ tên bảng hoặc bí danh cho mọi cột (bài học P30).
-- Migration này KHÔNG mở đăng ký: việc đó làm ở file .env của Supabase (docs/SELFHOST.md mục 12.1).

begin;

-- A. Tên người lấy từ Google (P5): auth.identities do GoTrue ghi lúc đăng nhập, người dùng không tự
-- sửa được như raw_user_meta_data. Thứ tự: full_name, name, email, id.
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
      (select case
                when u.deleted_at is not null then 'Người dùng đã xoá'
                else coalesce(
                  (select coalesce(
                            nullif(left(trim(i.identity_data->>'full_name'), 100), ''),
                            nullif(left(trim(i.identity_data->>'name'), 100), ''))
                   from auth.identities i
                   where i.user_id = u.id
                     and i.provider = 'google'
                   order by i.last_sign_in_at desc nulls last
                   limit 1),
                  u.email,
                  u.id::text)
              end
       from auth.users u
       where u.id = p_user_id),
      p_user_id::text)
  end;
$$;

-- B. Tài khoản đang bị chặn hoặc đã bị xoá (P6). Một nguồn duy nhất: cột của GoTrue.
create or replace function public.is_blocked(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from auth.users u
    where u.id = p_user_id
      and (u.banned_until > now() or u.deleted_at is not null)
  );
$$;

-- C. Giới hạn theo ngày (P2). Mọi hàm ghi quán đều ghi đúng một dòng nhật ký trong cùng giao dịch,
-- nên kiểm ở đây là kiểm được mọi đường ghi: báo lỗi thì cả giao dịch bị huỷ.
create index audit_log_actor_action_idx on public.audit_log (actor_id, action, created_at desc);

create or replace function public.enforce_contribution_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer;
  v_used integer;
begin
  -- Chạy từ Studio: không có người đăng nhập.
  if new.actor_id is null then
    return new;
  end if;

  if public.is_blocked(new.actor_id) then
    raise exception 'user_blocked' using errcode = 'PT403';
  end if;

  if exists (
    select 1
    from public.user_roles ur
    where ur.user_id = new.actor_id
      and ur.role in ('manager', 'admin')
  ) then
    return new;
  end if;

  v_limit := case new.action
    when 'place_create' then 20
    when 'proposal_submit' then 30
    when 'place_update' then 100
  end;
  if v_limit is null then
    return new;
  end if;

  select count(*)
    into v_used
  from public.audit_log al
  where al.actor_id = new.actor_id
    and al.action = new.action
    and al.created_at > now() - interval '24 hours';

  if v_used >= v_limit then
    raise exception 'daily_limit_reached' using errcode = 'PT429';
  end if;

  return new;
end;
$$;

create trigger audit_log_enforce_limits
  before insert on public.audit_log
  for each row
  execute function public.enforce_contribution_limits();

-- D. Giới hạn ảnh (P3): 300 file đang lưu mỗi người (vai trò user), 5 GB cho cả kho ảnh.
create or replace function public.photo_quota_available()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (
      public.has_role('manager')
      or (
        select count(*)
        from storage.objects o
        where o.bucket_id = 'place-photos'
          and o.name like auth.uid()::text || '/%'
      ) < 300
    )
    and (
      select coalesce(sum(coalesce((o.metadata->>'size')::bigint, 0)), 0)
      from storage.objects o
      where o.bucket_id = 'place-photos'
    ) < 5368709120;
$$;

-- Như F.4 của 20261215000100, thêm: không bị chặn, và còn chỗ.
create or replace function public.can_upload_place_photo(p_place_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_place_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and not public.is_blocked(auth.uid())
    and (
      not exists (select 1 from public.places p where p.id::text = p_place_id)
      or exists (
        select 1 from public.places p
        where p.id::text = p_place_id
          and p.deleted_at is null
          and public.can_view_place(p.id)
      )
    )
    and public.photo_quota_available();
$$;

-- 10 MB mỗi file: web nén ảnh trước khi tải lên nên không chạm tới.
update storage.buckets b
set file_size_limit = 10485760
where b.id = 'place-photos';

-- E. Kiểm dữ liệu quán (P4), khớp placeFormSchema của web. Người lạ gọi thẳng API được, không qua form.

-- E.1 Link Google Maps: https và đúng host. Ngay sau host phải là / ? # hoặc hết chuỗi, để chặn
-- dạng https://google.com.evil.com và https://maps.google.com@evil.com.
create or replace function public.is_google_maps_url(p_url text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select p_url ~* '^https://((www\.|maps\.)?google\.[a-z]{2,3}(\.[a-z]{2,3})?|maps\.app\.goo\.gl|goo\.gl)([/?#]|$)';
$$;

-- E.2 Giờ mở cửa: null, hoặc đủ 7 ngày, mỗi ngày tối đa 3 khung HH:MM.
create or replace function public.is_valid_opening_hours(p_hours jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  v_days constant text[] := array['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  v_day text;
  v_range jsonb;
begin
  if p_hours is null or jsonb_typeof(p_hours) = 'null' then
    return true;
  end if;
  if jsonb_typeof(p_hours) <> 'object' then
    return false;
  end if;
  if not (p_hours ?& v_days)
    or (select count(*) from jsonb_object_keys(p_hours)) <> cardinality(v_days) then
    return false;
  end if;

  foreach v_day in array v_days
  loop
    if jsonb_typeof(p_hours->v_day) <> 'array' then
      return false;
    end if;
    if jsonb_array_length(p_hours->v_day) > 3 then
      return false;
    end if;

    for v_range in
      select e.value from jsonb_array_elements(p_hours->v_day) as e(value)
    loop
      if jsonb_typeof(v_range) <> 'object'
        or jsonb_typeof(v_range->'open') is distinct from 'string'
        or jsonb_typeof(v_range->'close') is distinct from 'string' then
        return false;
      end if;
      if v_range->>'open' !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        or v_range->>'close' !~ '^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$' then
        return false;
      end if;
    end loop;
  end loop;

  return true;
end;
$$;

-- E.3 Kiểm cả dữ liệu quán. Mỗi phép ép kiểu chỉ chạy sau khi đã kiểm kiểu JSON.
create or replace function public.assert_valid_place_payload(p_payload jsonb)
returns void
language plpgsql
immutable
set search_path = public
as $$
declare
  v_field record;
  v_value jsonb;
  v_latitude jsonb;
  v_longitude jsonb;
  v_price_min numeric;
  v_price_max numeric;
begin
  if jsonb_typeof(p_payload) is distinct from 'object' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  if octet_length(p_payload::text) > 65536 then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;

  -- Tên
  if jsonb_typeof(p_payload->'name') is distinct from 'string' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  if char_length(trim(p_payload->>'name')) not between 1 and 200 then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;

  -- Các trường chữ không bắt buộc
  for v_field in
    select f.key, f.max_length
    from (values
      ('address', 500),
      ('google_place_ref', 300),
      ('story', 5000),
      ('google_maps_url', 2000)
    ) as f(key, max_length)
  loop
    v_value := p_payload->v_field.key;
    if v_value is not null and jsonb_typeof(v_value) <> 'null' then
      if jsonb_typeof(v_value) <> 'string' then
        raise exception 'invalid_payload' using errcode = '22023';
      end if;
      if char_length(p_payload->>v_field.key) > v_field.max_length then
        raise exception 'invalid_payload' using errcode = '22023';
      end if;
    end if;
  end loop;

  if p_payload->>'google_maps_url' is not null
    and not public.is_google_maps_url(p_payload->>'google_maps_url') then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;

  -- Toạ độ: cùng có hoặc cùng trống
  v_latitude := nullif(p_payload->'latitude', 'null'::jsonb);
  v_longitude := nullif(p_payload->'longitude', 'null'::jsonb);
  if (v_latitude is null) <> (v_longitude is null) then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  if v_latitude is not null then
    if jsonb_typeof(v_latitude) <> 'number' or jsonb_typeof(v_longitude) <> 'number' then
      raise exception 'invalid_payload' using errcode = '22023';
    end if;
    if (p_payload->>'latitude')::numeric not between -90 and 90
      or (p_payload->>'longitude')::numeric not between -180 and 180 then
      raise exception 'invalid_payload' using errcode = '22023';
    end if;
  end if;

  -- Giá: số nguyên không âm vừa kiểu integer, thấp nhất không quá cao nhất
  for v_field in
    select f.key from (values ('price_min_vnd'), ('price_max_vnd')) as f(key)
  loop
    v_value := nullif(p_payload->v_field.key, 'null'::jsonb);
    if v_value is not null then
      if jsonb_typeof(v_value) <> 'number' then
        raise exception 'invalid_payload' using errcode = '22023';
      end if;
      if (p_payload->>v_field.key)::numeric not between 0 and 2147483647
        or (p_payload->>v_field.key)::numeric <> trunc((p_payload->>v_field.key)::numeric) then
        raise exception 'invalid_payload' using errcode = '22023';
      end if;
    end if;
  end loop;
  v_price_min := (p_payload->>'price_min_vnd')::numeric;
  v_price_max := (p_payload->>'price_max_vnd')::numeric;
  if v_price_min > v_price_max then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;

  if not public.is_valid_opening_hours(p_payload->'opening_hours') then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;

  -- Nhóm, nhãn: mảng id
  for v_field in
    select f.key from (values ('category_ids'), ('tag_ids')) as f(key)
  loop
    if jsonb_typeof(p_payload->v_field.key) is distinct from 'array' then
      raise exception 'invalid_payload' using errcode = '22023';
    end if;
    if jsonb_array_length(p_payload->v_field.key) > 50 then
      raise exception 'invalid_payload' using errcode = '22023';
    end if;
    if exists (
      select 1
      from jsonb_array_elements(p_payload->v_field.key) as e(value)
      where jsonb_typeof(e.value) <> 'string'
        or e.value #>> '{}'
             !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    ) then
      raise exception 'invalid_payload' using errcode = '22023';
    end if;
  end loop;

  -- Ảnh: chi tiết từng ảnh do prepare_place_payload kiểm
  if jsonb_typeof(p_payload->'photos') is distinct from 'array' then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  if jsonb_array_length(p_payload->'photos') > 20
    or exists (
      select 1
      from jsonb_array_elements(p_payload->'photos') as e(value)
      where jsonb_typeof(e.value) <> 'object'
    ) then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
end;
$$;

-- E.4 Như mục E.2 của 20261215000100, chỉ thay khối kiểm kiểu ở đầu hàm bằng assert_valid_place_payload.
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
  perform public.assert_valid_place_payload(p_payload);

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

-- F. Chặn tài khoản và danh sách người dùng (P6)

-- F.1 Ba loại nhật ký mới
alter table public.audit_log drop constraint audit_log_action_check;
alter table public.audit_log add constraint audit_log_action_check check (action in (
  'place_create', 'place_update', 'place_delete', 'place_undelete',
  'place_approve', 'place_reject', 'place_resubmit',
  'proposal_submit', 'proposal_withdraw', 'proposal_approve', 'proposal_reject',
  'version_restore', 'role_change',
  'category_create', 'category_update', 'category_delete',
  'tag_create', 'tag_update', 'tag_delete',
  'user_block', 'user_unblock', 'user_erase'
));

-- F.2 Chặn / bỏ chặn. Chỉ admin; chỉ chặn được vai trò user (manager, admin phải hạ vai trò trước).
create or replace function public.set_user_blocked(p_user_id uuid, p_blocked boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_blocked boolean;
begin
  if auth.uid() is null then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not public.has_role('admin') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_blocked is null then
    raise exception 'invalid_blocked' using errcode = '22023';
  end if;

  select coalesce(u.banned_until > now(), false)
    into v_is_blocked
  from auth.users u
  where u.id = p_user_id
    and u.deleted_at is null
  for update;
  if not found then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;

  if p_blocked and (
    exists (select 1 from public.app_owner ao where ao.user_id = p_user_id)
    or exists (select 1 from public.user_roles ur where ur.user_id = p_user_id)
  ) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  if v_is_blocked = p_blocked then
    return;
  end if;

  update auth.users u
  set banned_until = case when p_blocked then now() + interval '100 years' end
  where u.id = p_user_id;

  perform public.write_audit_log(
    case when p_blocked then 'user_block' else 'user_unblock' end,
    public.audit_user_label(auth.uid())
      || case when p_blocked then ' chặn tài khoản của ' else ' bỏ chặn tài khoản của ' end
      || public.audit_user_label(p_user_id),
    null, p_user_id, null, null, null);
end;
$$;

-- F.3 Thêm cột is_blocked (đổi kiểu trả nên phải bỏ rồi tạo lại). Chỉ admin.
drop function public.list_users();

create function public.list_users()
returns table (
  user_id uuid,
  label text,
  email text,
  role text,
  is_owner boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  is_blocked boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.has_role('admin') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  return query
  select
    u.id,
    public.audit_user_label(u.id),
    u.email::text,
    coalesce(ur.role, 'user'),
    exists (select 1 from public.app_owner ao where ao.user_id = u.id),
    u.created_at,
    u.last_sign_in_at,
    coalesce(u.banned_until > now(), false)
  from auth.users u
  left join public.user_roles ur on ur.user_id = u.id
  where u.deleted_at is null
    and u.is_anonymous is not true
  order by u.created_at;
end;
$$;

-- G. Xoá tài khoản theo yêu cầu (P8). Chỉ chạy trong Studio, bằng supabase/ops/erase_account/2_xoa.sql.
-- Giữ dòng auth.users ở dạng rỗng: xoá hẳn sẽ kéo theo mọi quán đã duyệt của người đó.
-- Trả các file ảnh không còn dùng để xoá trong Studio (Storage chặn xoá file bằng SQL).
create or replace function public.erase_user_account(p_user_id uuid)
returns table (file_path text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted_label constant text := 'Người dùng đã xoá';
  v_label text;
begin
  perform 1
  from auth.users u
  where u.id = p_user_id
    and u.deleted_at is null
  for update;
  if not found then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.app_owner ao where ao.user_id = p_user_id)
    or exists (select 1 from public.user_roles ur where ur.user_id = p_user_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  v_label := public.audit_user_label(p_user_id);

  -- Dữ liệu riêng và đề xuất. Lượt vuốt xoá trước: trigger của nó còn sửa place_user_state.
  delete from public.swipe_events se where se.user_id = p_user_id;
  delete from public.visits vi where vi.user_id = p_user_id;
  delete from public.place_user_state pus where pus.user_id = p_user_id;
  delete from public.place_proposals pr where pr.created_by = p_user_id;

  -- Quán chưa duyệt: xoá hẳn, kéo theo ảnh, phiên bản, đề xuất của quán. Quán đã duyệt giữ lại.
  delete from public.places p
  where p.user_id = p_user_id
    and p.review_status <> 'approved';

  -- Nhật ký: giữ dòng, bỏ tên. Tắt trigger chặn sửa chỉ trong giao dịch này.
  alter table public.audit_log disable trigger audit_log_no_update_delete;

  update public.audit_log al
  set summary = case
        when starts_with(al.summary, al.actor_name)
          then v_deleted_label || substr(al.summary, char_length(al.actor_name) + 1)
        else al.summary
      end,
      actor_name = v_deleted_label,
      details = al.details - 'note'
  where al.actor_id = p_user_id;

  update public.audit_log al
  set summary = replace(al.summary, ' của ' || v_label, ' của ' || v_deleted_label)
  where al.target_user_id = p_user_id;

  alter table public.audit_log enable trigger audit_log_no_update_delete;

  -- Phiên đăng nhập, thông tin Google và bản ghi đăng nhập của GoTrue (có email).
  delete from auth.sessions s where s.user_id = p_user_id;
  delete from auth.refresh_tokens rt where rt.user_id = p_user_id::text;
  delete from auth.identities i where i.user_id = p_user_id;
  delete from auth.one_time_tokens ott where ott.user_id = p_user_id;
  delete from auth.mfa_factors mf where mf.user_id = p_user_id;
  delete from auth.flow_state fs where fs.user_id = p_user_id;
  delete from auth.audit_log_entries ale where ale.payload->>'actor_id' = p_user_id::text;

  update auth.users u
  set email = null,
      phone = null,
      encrypted_password = null,
      raw_user_meta_data = '{}'::jsonb,
      raw_app_meta_data = '{}'::jsonb,
      email_change = '',
      phone_change = '',
      confirmation_token = '',
      recovery_token = '',
      email_change_token_new = '',
      email_change_token_current = '',
      phone_change_token = '',
      deleted_at = now(),
      banned_until = now() + interval '100 years'
  where u.id = p_user_id;

  perform public.write_audit_log(
    'user_erase',
    public.audit_user_label(null) || ' xoá tài khoản ' || left(p_user_id::text, 8) || ' theo yêu cầu',
    null, p_user_id, null, null, null);

  return query
  select o.name
  from storage.objects o
  where o.bucket_id = 'place-photos'
    and o.name like p_user_id::text || '/%'
    and not public.photo_path_in_use(o.name)
  order by o.name;
end;
$$;

-- H. Siết quyền (P7)

-- H.1 anon: không còn quyền gì trong schema public. Thu cả từ PUBLIC, vì Postgres tự cấp quyền gọi
-- hàm cho PUBLIC lúc tạo hàm.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon;

-- H.2 authenticated: bỏ các quyền web không dùng
revoke truncate, references, trigger on all tables in schema public from authenticated;
revoke update on public.swipe_events from authenticated;
revoke execute on function public.apply_swipe_event_to_score() from authenticated;
revoke execute on function public.set_place_review_status() from authenticated;
revoke execute on function public.set_updated_at() from authenticated;

alter function public.set_updated_at() set search_path = public;

-- H.3 Hàm nội bộ
revoke execute on function public.is_blocked(uuid) from public, anon, authenticated;
revoke execute on function public.enforce_contribution_limits() from public, anon, authenticated;
revoke execute on function public.photo_quota_available() from public, anon, authenticated;
revoke execute on function public.is_google_maps_url(text) from public, anon, authenticated;
revoke execute on function public.is_valid_opening_hours(jsonb) from public, anon, authenticated;
revoke execute on function public.assert_valid_place_payload(jsonb) from public, anon, authenticated;
revoke execute on function public.erase_user_account(uuid)
  from public, anon, authenticated, service_role;

-- H.4 Hàm cho web
grant execute on function public.set_user_blocked(uuid, boolean) to authenticated;
grant execute on function public.list_users() to authenticated;

-- H.5 Bảng, sequence, hàm tạo sau này phải cấp quyền rõ ràng
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
alter default privileges for role postgres
  revoke execute on functions from public;

commit;
