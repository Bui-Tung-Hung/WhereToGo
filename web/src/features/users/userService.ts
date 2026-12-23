import { assertOnline } from '../../lib/onlineGuard';
import type { Role } from '../roles/roleRepository';
import { setUserBlockedRecord, setUserRoleRecord } from './userRepository';

/**
 * Đổi vai trò của một tài khoản (P11 PLAN-SELFHOST-2C.md). Chỉ admin; database kiểm quyền và chặn
 * đổi tài khoản chủ.
 *
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function setUserRole(userId: string, role: Role): Promise<void> {
  assertOnline();
  await setUserRoleRecord(userId, role);
}

/**
 * Chặn hoặc bỏ chặn một tài khoản (P6 PLAN-SELFHOST-2D.md). Chỉ admin; database kiểm quyền và từ
 * chối chặn chủ, quản trị viên, quản lý.
 *
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {ApiError} Khi hàm database báo lỗi.
 */
export async function setUserBlocked(userId: string, blocked: boolean): Promise<void> {
  assertOnline();
  await setUserBlockedRecord(userId, blocked);
}
