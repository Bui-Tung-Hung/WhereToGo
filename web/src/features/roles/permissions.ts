import type { Place } from '../places/types';
import { ROLE_ORDER, type Role } from './roleRepository';

/** Tên vai trò hiện ở trang Cài đặt (P19 PLAN-SELFHOST-2A.md). */
export const ROLE_LABELS: Record<Role, string> = {
  user: 'Người dùng',
  manager: 'Quản lý',
  admin: 'Quản trị viên',
};

/** `role` có quyền bằng hoặc cao hơn `required` không (user < manager < admin). */
export function hasRole(role: Role, required: Role): boolean {
  return ROLE_ORDER.indexOf(role) >= ROLE_ORDER.indexOf(required);
}

/** Được tạo, sửa, xoá nhóm và lựa chọn của bộ lọc không (P13: chỉ admin). */
export function canManageTaxonomy(role: Role): boolean {
  return hasRole(role, 'admin');
}

/**
 * Được sửa, xoá các trường chung của quán không (P6 PLAN-SELFHOST-2A.md), khớp hàm
 * `can_edit_place` trong database: không ai sửa được quán đã xoá mềm (P8 PLAN-SELFHOST-2B.md);
 * còn lại manager/admin sửa mọi quán, user chỉ sửa quán mình tạo mà chưa được duyệt.
 *
 * @param place Quán cần kiểm (`userId` là người tạo quán).
 * @param role Vai trò của người đang đăng nhập.
 * @param currentUserId Id người đang đăng nhập; `null` khi chưa biết.
 */
export function canEditPlace(
  place: Pick<Place, 'userId' | 'reviewStatus' | 'deletedAt'>,
  role: Role,
  currentUserId: string | null,
): boolean {
  return (
    place.deletedAt === null &&
    (hasRole(role, 'manager') ||
      (place.userId === currentUserId && place.reviewStatus !== 'approved'))
  );
}
