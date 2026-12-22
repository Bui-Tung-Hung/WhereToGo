import type { PlacePayload } from '../places/placePayload';

/** Lý do tạo một phiên bản (P4 PLAN-SELFHOST-2B.md). */
export type VersionReason = 'migration' | 'create' | 'update' | 'proposal' | 'restore';

/** Một phiên bản của quán, không kèm ảnh chụp (danh sách lịch sử). */
export interface PlaceVersionSummary {
  id: string;
  placeId: string;
  versionNo: number;
  reason: VersionReason;
  proposalId: string | null;
  /** Id phiên bản được khôi phục (chỉ khi `reason` là `restore`). */
  restoredFrom: string | null;
  /** `null` khi tạo từ Studio hoặc tài khoản đã bị xoá. */
  createdBy: string | null;
  createdAt: string;
}

/** Một phiên bản kèm ảnh chụp đầy đủ phần chung của quán. */
export interface PlaceVersionDetail extends PlaceVersionSummary {
  snapshot: PlacePayload;
}

/** Nhãn lý do của phiên bản (P9 PLAN-SELFHOST-2C.md). */
export const VERSION_REASON_LABELS: Record<VersionReason, string> = {
  migration: 'Dữ liệu ban đầu',
  create: 'Tạo quán',
  update: 'Sửa',
  proposal: 'Duyệt đề xuất',
  restore: 'Khôi phục bản cũ',
};
