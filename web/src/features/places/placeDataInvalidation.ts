import type { QueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from './queryKeys';

/**
 * Làm mới mọi dữ liệu có thể đổi sau một lần ghi quán (P15 PLAN-SELFHOST-2C.md): danh sách và
 * chi tiết quán, hàng chờ và quán đã xoá, đề xuất, lịch sử phiên bản, nhật ký. Gọi sau khi tạo,
 * sửa, xoá quán, các việc của khung "Duyệt quán", Duyệt / Từ chối / Rút đề xuất, khôi phục bản.
 * Phiên bản không đổi sau khi tạo, nên `['version', id]` không cần làm mới.
 */
export function invalidatePlaceData(queryClient: QueryClient): void {
  for (const queryKey of [
    QUERY_KEYS.places,
    QUERY_KEYS.review,
    QUERY_KEYS.proposals,
    QUERY_KEYS.versions,
    QUERY_KEYS.auditLog,
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}
