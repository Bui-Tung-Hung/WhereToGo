import { logger } from '../../lib/logger';
import { supabase } from '../../lib/supabaseClient';
import { unwrap } from '../../lib/supabaseResult';

/** Vai trò của một tài khoản (P1 PLAN-SELFHOST-2A.md). */
export type Role = 'user' | 'manager' | 'admin';

/** Các vai trò theo thứ tự quyền tăng dần: user < manager < admin. */
export const ROLE_ORDER: readonly Role[] = ['user', 'manager', 'admin'];

function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLE_ORDER as readonly string[]).includes(value);
}

/**
 * Vai trò của user đang đăng nhập, đọc bằng RPC `my_role` (không có dòng trong `user_roles`
 * thì database trả `'user'`). Giá trị lạ được log cảnh báo và coi là `'user'`. Gọi bằng `GET` để có hạn
 * chờ như mọi việc đọc (P35 PLAN-Y11.md).
 *
 * @throws {ApiError} Khi RPC trả lỗi.
 */
export async function fetchMyRole(): Promise<Role> {
  const role = await unwrap<unknown>(supabase.rpc('my_role', {}, { get: true }));
  if (isRole(role)) {
    return role;
  }
  logger.warn('unknown_role', { role });
  return 'user';
}
