-- WhereToGo — hàm đọc cho các trang quản lý: tên người, danh sách tài khoản
-- Đợt 2c tự host (docs/PLAN-SELFHOST-2C.md mục 2.1). Chỉ THÊM 2 hàm đọc: web 0.5.0 vẫn chạy được.
-- Chạy đúng MỘT lần trong SQL Editor, SAU "PHẦN TRƯỚC" của supabase/checks/20261221000100_verify.sql.
-- Không ghi nhật ký (chỉ đọc). Mọi cột ghi rõ bí danh, để không trùng với cột trả về của plpgsql
-- (bài học P30).

begin;

-- A. Tên người cho hàng chờ, lịch sử, quán đã xoá (P13). Chỉ manager/admin, tối đa 200 id.
create or replace function public.list_user_labels(p_user_ids uuid[])
returns table (user_id uuid, label text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.has_role('manager') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_user_ids is null or cardinality(p_user_ids) > 200 then
    raise exception 'invalid_user_ids' using errcode = '22023';
  end if;

  return query
  select ids.id, public.audit_user_label(ids.id)
  from (select distinct x.id from unnest(p_user_ids) as x(id)) as ids;
end;
$$;

-- B. Danh sách tài khoản cho trang "Người dùng" (P11). Chỉ admin.
create or replace function public.list_users()
returns table (
  user_id uuid,
  label text,
  email text,
  role text,
  is_owner boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz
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
    u.last_sign_in_at
  from auth.users u
  left join public.user_roles ur on ur.user_id = u.id
  where u.deleted_at is null
    and u.is_anonymous is not true
  order by u.created_at;
end;
$$;

-- C. Quyền gọi
revoke execute on function public.list_user_labels(uuid[]) from public, anon;
revoke execute on function public.list_users() from public, anon;
grant execute on function public.list_user_labels(uuid[]) to authenticated;
grant execute on function public.list_users() to authenticated;

commit;
