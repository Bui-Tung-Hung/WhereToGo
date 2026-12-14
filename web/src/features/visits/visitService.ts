import { assertOnline } from '../../lib/onlineGuard';
import { getCurrentUserId } from '../auth/authService';
import { upsertPersonalState } from '../places/placeRepository';
import type { PlaceStatus } from '../places/types';
import { deleteVisit, insertVisit, type InsertVisitInput, type Visit } from './visitRepository';

/**
 * Thêm một lần đi. Nếu trạng thái hiện tại của địa điểm chưa phải "Đã đi"
 * thì tự chuyển sang "Đã đi" (D16 PLAN.md). Trạng thái là dữ liệu riêng của người đang đăng
 * nhập: chỉ ghi đúng cột `status` của dòng `place_user_state` (P9 PLAN-SELFHOST-2A.md), không
 * đụng bảng `places` nên quán không nhảy lên "Mới cập nhật" (P10).
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function addVisit(
  input: InsertVisitInput,
  currentStatus: PlaceStatus,
): Promise<Visit> {
  assertOnline();
  const visit = await insertVisit(input);
  if (currentStatus !== 'visited') {
    await upsertPersonalState(await getCurrentUserId(), input.placeId, { status: 'visited' });
  }
  return visit;
}

/**
 * Xoá một lần đi. KHÔNG bao giờ đổi trạng thái của địa điểm (D16 — chỉ đổi
 * thủ công trong form hoặc sheet "Sửa đánh giá").
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function removeVisit(id: string): Promise<void> {
  assertOnline();
  await deleteVisit(id);
}
