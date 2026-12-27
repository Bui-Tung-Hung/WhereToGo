import { logger } from '../../lib/logger';
import { supabase } from '../../lib/supabaseClient';
import { assertNoError, unwrap } from '../../lib/supabaseResult';
import { ROLE_ORDER, type Role } from '../roles/roleRepository';
import type { AppUser, UserLabels } from './types';

/** Một dòng của hàm `list_users` (tên cột DB). */
interface UserRow {
  user_id: string;
  label: string;
  email: string | null;
  role: string;
  is_owner: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  is_blocked: boolean;
}

/** Một dòng của hàm `list_user_labels`. */
interface UserLabelRow {
  user_id: string;
  label: string;
}

function toRole(value: string): Role {
  if ((ROLE_ORDER as readonly string[]).includes(value)) {
    return value as Role;
  }
  logger.warn('unknown_role', { role: value });
  return 'user';
}

/**
 * Mọi tài khoản, cũ nhất trước (RPC `list_users`, P11 PLAN-SELFHOST-2C.md). Chỉ admin. Vai trò
 * lạ được log cảnh báo và coi là `'user'`, như `fetchMyRole`. Gọi bằng `GET` để có hạn chờ như mọi việc
 * đọc (P35 PLAN-Y11.md).
 *
 * @throws {ApiError} Khi hàm database báo lỗi (42501 khi không phải admin).
 */
export async function listUsers(): Promise<AppUser[]> {
  const rows = await unwrap<UserRow[]>(supabase.rpc('list_users', {}, { get: true }));
  return (rows ?? []).map((row) => ({
    id: row.user_id,
    label: row.label,
    email: row.email,
    role: toRole(row.role),
    isOwner: row.is_owner,
    createdAt: row.created_at,
    lastSignInAt: row.last_sign_in_at,
    isBlocked: row.is_blocked,
  }));
}

/**
 * Đổi vai trò của một tài khoản (RPC `set_user_role`, P11 PLAN-SELFHOST-2B.md). Chỉ admin;
 * tài khoản chủ không đổi được.
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function setUserRoleRecord(userId: string, role: Role): Promise<void> {
  await assertNoError(supabase.rpc('set_user_role', { p_user_id: userId, p_role: role }));
}

/**
 * Chặn hoặc bỏ chặn một tài khoản (RPC `set_user_blocked`, P6 PLAN-SELFHOST-2D.md). Chỉ admin; chỉ
 * chặn được tài khoản có vai trò "Người dùng".
 *
 * @throws {ApiError} Khi hàm database báo lỗi (42501 khi không đủ quyền hoặc không chặn được người
 *   này, P0002 khi không có tài khoản).
 */
export async function setUserBlockedRecord(userId: string, blocked: boolean): Promise<void> {
  await assertNoError(supabase.rpc('set_user_blocked', { p_user_id: userId, p_blocked: blocked }));
}

/**
 * Tên người theo id (RPC `list_user_labels`, P13 PLAN-SELFHOST-2C.md). Chỉ manager/admin, tối đa
 * 200 id mỗi lần. Gọi bằng `GET` để có hạn chờ như mọi việc đọc (P35 PLAN-Y11.md).
 *
 * @throws {ApiError} Khi hàm database báo lỗi (42501 khi không đủ quyền, 22023 khi quá 200 id).
 */
export async function listUserLabels(ids: readonly string[]): Promise<UserLabels> {
  const rows = await unwrap<UserLabelRow[]>(
    supabase.rpc('list_user_labels', { p_user_ids: [...ids] }, { get: true }),
  );
  return Object.fromEntries((rows ?? []).map((row) => [row.user_id, row.label]));
}
