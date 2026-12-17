import { assertOnline } from '../../lib/onlineGuard';
import { approvePlace, rejectPlace, resubmitPlace, undeletePlace } from './reviewRepository';

/** Một việc trong khung "Duyệt quán". */
export type ReviewAction =
  | { kind: 'approve' }
  | { kind: 'reject'; note: string | null }
  | { kind: 'resubmit' }
  | { kind: 'undelete' };

/**
 * Chạy một việc duyệt trên quán (P8, P9 PLAN-SELFHOST-2B.md). Database kiểm quyền:
 * - duyệt, từ chối: manager/admin, quán đang chờ duyệt;
 * - gửi duyệt lại: người tạo quán, quán bị từ chối;
 * - khôi phục: manager/admin, quán đã xoá mềm.
 *
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function runReviewAction(placeId: string, action: ReviewAction): Promise<void> {
  assertOnline();
  switch (action.kind) {
    case 'approve':
      await approvePlace(placeId);
      return;
    case 'reject':
      await rejectPlace(placeId, action.note);
      return;
    case 'resubmit':
      await resubmitPlace(placeId);
      return;
    case 'undelete':
      await undeletePlace(placeId);
      return;
  }
}
