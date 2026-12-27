/** Mã trả về khi không có máy chủ nào trả lời thật: 0 là không gọi được, còn lại là của cổng đứng trước. */
const UNREACHABLE_STATUSES: ReadonlySet<number> = new Set([0, 502, 503, 504]);

/** `true` khi mã HTTP nghĩa là không gọi được máy chủ hoặc database (P29, P39 PLAN-Y11.md). */
export function isUnreachableStatus(status: number): boolean {
  return UNREACHABLE_STATUSES.has(status);
}
