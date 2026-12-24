-- WhereToGo — vá 4 chỗ hở sau khi mở đăng ký: link Maps giả, tên vô hình, số sai dạng, tên cũ trong nhật ký
-- Đợt 2e tự host (docs/PLAN-SELFHOST-2E.md mục 2.1). Web 0.7.0 vẫn chạy được sau migration này.
-- Chạy đúng MỘT lần trong SQL Editor, SAU "PHẦN TRƯỚC" của supabase/checks/20261223000200_verify.sql.
-- Chạy lại sẽ báo lỗi ở bước C (cột đã có) và không đổi gì.
-- Mọi hàm đều ghi rõ tên bảng hoặc bí danh cho mọi cột (bài học P30). Quyền gọi hàm giữ nguyên.

begin;

-- A. Link Google Maps (P1–P3). Danh sách host cố định, vì mẫu kiểu google.<đuôi bất kỳ> nhận cả tên miền
-- của người khác (google.abc.xyz, google.co.nl). Ba điều kiện:
-- 1. không có khoảng trắng, ký tự điều khiển, dấu \ (trình duyệt tự bỏ hoặc đổi chúng);
-- 2. đúng host và đúng đường dẫn bản đồ, để loại www.google.com/url?q=<trang khác>;
-- 3. đường dẫn không có đoạn . hoặc .. (kể cả %2e), vì trình duyệt rút gọn /maps/../url thành /url.
-- Luật này phải khớp isSupportedMapsUrl ở web/src/features/maps-link/parseGoogleMapsUrl.ts.
create or replace function public.is_google_maps_url(p_url text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select p_url !~ '[\u0001-\u0020\u007f\\]'
    and p_url ~* ('^https://('
      || '(www\.|maps\.)?google\.com(\.vn)?(/maps([/?#]|$)|/?\?)'
      || '|maps\.app\.goo\.gl([/?#]|$)'
      || '|goo\.gl/maps([/?#]|$)'
      || ')')
    and p_url !~* '^[^?#]*/(\.|%2e){1,2}([/?#]|$)';
$$;

-- B. Kiểm dữ liệu quán: như mục E.3 của 20261223000100, chỉ sửa phép kiểm tên, toạ độ và giá (P5, P6).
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
  -- Phải có ít nhất một ký tự nhìn thấy được: trim() chỉ cắt dấu cách. Danh sách là các ký tự điều
  -- khiển, khoảng trắng và ký tự vô hình của Unicode (P5).
  if p_payload->>'name' !~ ('[^\u0001-\u0020\u007f-\u00a0\u00ad\u034f\u061c\u115f-\u1160\u1680'
      || '\u17b4-\u17b5\u180b-\u180f\u2000-\u200f\u2028-\u202f\u205f-\u206f\u2800\u3000\u3164'
      || '\ufe00-\ufe0f\ufeff\uffa0]') then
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

  -- Toạ độ: cùng có hoặc cùng trống. Kiểm dạng chữ trước (P6): số quá nhỏ như 1e-400 qua được phép
  -- so khoảng nhưng lỗi khi ghi vào cột double precision.
  v_latitude := nullif(p_payload->'latitude', 'null'::jsonb);
  v_longitude := nullif(p_payload->'longitude', 'null'::jsonb);
  if (v_latitude is null) <> (v_longitude is null) then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  if v_latitude is not null then
    if jsonb_typeof(v_latitude) <> 'number' or jsonb_typeof(v_longitude) <> 'number' then
      raise exception 'invalid_payload' using errcode = '22023';
    end if;
    if p_payload->>'latitude' !~ '^-?[0-9]{1,3}(\.[0-9]{1,30})?$'
      or p_payload->>'longitude' !~ '^-?[0-9]{1,3}(\.[0-9]{1,30})?$' then
      raise exception 'invalid_payload' using errcode = '22023';
    end if;
    if (p_payload->>'latitude')::numeric not between -90 and 90
      or (p_payload->>'longitude')::numeric not between -180 and 180 then
      raise exception 'invalid_payload' using errcode = '22023';
    end if;
  end if;

  -- Giá: số nguyên không âm vừa kiểu integer, thấp nhất không quá cao nhất. Kiểm dạng chữ trước (P6):
  -- 20.0 bằng một số nguyên nhưng không ép được sang integer khi ghi.
  for v_field in
    select f.key from (values ('price_min_vnd'), ('price_max_vnd')) as f(key)
  loop
    v_value := nullif(p_payload->v_field.key, 'null'::jsonb);
    if v_value is not null then
      if jsonb_typeof(v_value) <> 'number' then
        raise exception 'invalid_payload' using errcode = '22023';
      end if;
      if p_payload->>v_field.key !~ '^[0-9]{1,10}$' then
        raise exception 'invalid_payload' using errcode = '22023';
      end if;
      if (p_payload->>v_field.key)::numeric not between 0 and 2147483647 then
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

-- C. Tên người được nhắc tới trong nhật ký, chụp đúng lúc ghi (P7)

-- C.1 Cột mới. Chỉ admin đọc được bảng này (RLS); web không đọc cột này.
alter table public.audit_log add column target_name text;

comment on column public.audit_log.target_name is
  'Tên của target_user_id đúng như đã ghi trong summary, để xoá tài khoản thay được cả tên cũ.';

-- C.2 Như mục B của 20261215000100, chỉ thêm target_name.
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
    actor_id, actor_name, action, place_id, target_user_id, target_name, proposal_id, version_id,
    summary, details
  )
  values (
    auth.uid(), public.audit_user_label(auth.uid()), p_action, p_place_id, p_target_user_id,
    case when p_target_user_id is not null then public.audit_user_label(p_target_user_id) end,
    p_proposal_id, p_version_id, p_summary, coalesce(p_details, '{}'::jsonb)
  );
end;
$$;

-- C.3 Điền các dòng đã có (P8), chỉ khi câu nhật ký chứa đúng tên hiện tại. Tắt trigger chặn sửa chỉ
-- trong giao dịch này.
alter table public.audit_log disable trigger audit_log_no_update_delete;

update public.audit_log al
set target_name = public.audit_user_label(al.target_user_id)
where al.target_user_id is not null
  and position(' của ' || public.audit_user_label(al.target_user_id) in al.summary) > 0;

alter table public.audit_log enable trigger audit_log_no_update_delete;

-- D. Xoá tài khoản: như mục G của 20261223000100, chỉ sửa câu thay tên người được nhắc tới (P7).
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

  -- Thay đúng cái tên đã nằm trong câu (target_name), không phải tên hiện tại: người này có thể đã đổi
  -- tên Google. Dòng cũ không có target_name thì dùng tên hiện tại.
  update public.audit_log al
  set summary = replace(
        al.summary,
        ' của ' || coalesce(al.target_name, v_label),
        ' của ' || v_deleted_label),
      target_name = case when al.target_name is not null then v_deleted_label end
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

commit;
