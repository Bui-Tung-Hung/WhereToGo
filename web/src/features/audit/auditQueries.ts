import { useInfiniteQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '../places/queryKeys';
import { getNextAuditCursor } from './auditPaging';
import { AUDIT_PAGE_SIZE, listAuditLog } from './auditRepository';

/** Nhật ký theo từng trang 50 dòng, mới nhất trước (P12 PLAN-SELFHOST-2C.md; chỉ admin). */
export function useAuditLog() {
  return useInfiniteQuery({
    queryKey: QUERY_KEYS.auditLog,
    queryFn: ({ pageParam }) => listAuditLog(pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => getNextAuditCursor(lastPage, AUDIT_PAGE_SIZE),
  });
}
