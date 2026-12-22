/**
 * Mốc của trang nhật ký kế tiếp (P12 PLAN-SELFHOST-2C.md): trang vừa tải đủ `pageSize` dòng thì
 * trả `id` của dòng cuối (trang sau lấy các dòng có `id` nhỏ hơn); ngược lại `undefined` (hết).
 *
 * @param lastPage Trang vừa tải, mới nhất trước.
 * @param pageSize Số dòng mỗi trang.
 */
export function getNextAuditCursor(
  lastPage: readonly { id: number }[],
  pageSize: number,
): number | undefined {
  if (lastPage.length < pageSize) {
    return undefined;
  }
  return lastPage[lastPage.length - 1]?.id;
}
