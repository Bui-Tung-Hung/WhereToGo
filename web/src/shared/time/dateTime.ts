/** Định dạng ngày giờ dùng chung, theo giờ của máy (P18 PLAN-SELFHOST-2C.md). */
const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/**
 * Hiện một thời điểm dạng `dd/mm/yyyy HH:mm` theo giờ của máy.
 *
 * @param iso Thời điểm ISO 8601 (ví dụ cột `timestamptz` do Supabase trả về).
 * @returns Ví dụ `"21/12/2026 14:05"`.
 */
export function formatDateTime(iso: string): string {
  const parts = DATE_TIME_FORMATTER.formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('day')}/${part('month')}/${part('year')} ${part('hour')}:${part('minute')}`;
}
