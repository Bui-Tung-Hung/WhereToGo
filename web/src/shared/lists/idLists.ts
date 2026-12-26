/** Thêm `id` vào cuối danh sách, hoặc bỏ ra nếu đã có; trả mảng mới. */
export function toggleId(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((current) => current !== id) : [...ids, id];
}

/** Hai danh sách có cùng tập id hay không, không kể thứ tự và số lần lặp. */
export function hasSameIds(first: readonly string[], second: readonly string[]): boolean {
  const firstIds = new Set(first);
  const secondIds = new Set(second);
  return firstIds.size === secondIds.size && [...firstIds].every((id) => secondIds.has(id));
}
