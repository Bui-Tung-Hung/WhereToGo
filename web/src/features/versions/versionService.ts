import { assertOnline } from '../../lib/onlineGuard';
import { restorePlaceVersionRecord } from './versionRepository';

/**
 * Khôi phục quán về một phiên bản cũ (P9 PLAN-SELFHOST-2C.md). Database kiểm quyền (manager/admin)
 * và trạng thái (quán chưa xoá).
 *
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function restorePlaceVersion(versionId: string): Promise<void> {
  assertOnline();
  await restorePlaceVersionRecord(versionId);
}
