import type { UserLabels } from './types';

/** Số ký tự đầu của id dùng làm mã ngắn. */
const SHORT_ID_LENGTH = 8;

/**
 * Mã ngắn của một tài khoản: hiện tạm khi chưa có tên, và là "Mã tài khoản" ở Cài đặt (P11
 * PLAN-SELFHOST-2D.md).
 */
export function shortUserId(userId: string): string {
  return userId.slice(0, SHORT_ID_LENGTH);
}

/**
 * Bỏ `null`, bỏ trùng và xếp thứ tự một danh sách id người, để cùng một tập id dùng chung cache
 * tên (`QUERY_KEYS.userLabels`).
 */
export function uniqueUserIds(ids: readonly (string | null)[]): string[] {
  return [...new Set(ids.filter((id): id is string => id !== null))].sort();
}

/**
 * Tên hiện cho một người (P13 PLAN-SELFHOST-2C.md).
 *
 * @param labels Tên theo id, `undefined` khi chưa tải xong.
 * @param userId Id người; `null` khi tài khoản đã bị xoá.
 * @returns Tên; "Người dùng đã xoá" khi `userId` là `null`; 8 ký tự đầu của id khi chưa có tên.
 */
export function getUserLabel(labels: UserLabels | undefined, userId: string | null): string {
  if (userId === null) {
    return 'Người dùng đã xoá';
  }
  return labels?.[userId] ?? shortUserId(userId);
}
