import type { Place } from '../places/types';
import { hasRole } from '../roles/permissions';
import type { Role } from '../roles/roleRepository';

/** Khung "Duyệt quán" hiện gì và cho bấm gì. */
export type ReviewPanelState =
  | { kind: 'none' }
  | { kind: 'deleted'; canUndelete: boolean }
  | { kind: 'pending'; canDecide: boolean }
  | { kind: 'rejected'; note: string | null; canResubmit: boolean };

/**
 * Tính trạng thái khung "Duyệt quán" của một quán (P8, P9 PLAN-SELFHOST-2B.md), khớp quyền của
 * các hàm database. Xét theo thứ tự: đã xoá → chờ duyệt → bị từ chối → còn lại không hiện.
 *
 * @param place Quán cần xét (`userId` là người tạo quán).
 * @param role Vai trò của người đang đăng nhập.
 * @param currentUserId Id người đang đăng nhập; `null` khi chưa biết.
 */
export function getReviewPanelState(
  place: Pick<Place, 'userId' | 'reviewStatus' | 'reviewNote' | 'deletedAt'>,
  role: Role,
  currentUserId: string | null,
): ReviewPanelState {
  if (place.deletedAt !== null) {
    return { kind: 'deleted', canUndelete: hasRole(role, 'manager') };
  }
  if (place.reviewStatus === 'pending') {
    return { kind: 'pending', canDecide: hasRole(role, 'manager') };
  }
  if (place.reviewStatus === 'rejected') {
    return {
      kind: 'rejected',
      note: place.reviewNote,
      canResubmit: place.userId === currentUserId,
    };
  }
  return { kind: 'none' };
}
