import {
  formatRanges,
  WEEKDAYS,
  type OpeningHours,
  type TimeRange,
  type Weekday,
} from './openingHours';

/**
 * Nhìn tuần giờ mở cửa theo cách "giờ chung + ngày đặc biệt" (P17, P23 PLAN-Y1-Y3.md): hàm thuần.
 *
 * Dữ liệu lưu vẫn đủ 7 ngày. Ngày đặc biệt là ngày có giờ khác hoặc nghỉ; mọi ngày còn lại dùng
 * cùng một giờ chung.
 */

/** Kiểu giờ có nhiều ngày nhất, không tính ngày nghỉ; bằng nhau thì lấy kiểu gặp trước từ T2. */
function findCommonPattern(week: OpeningHours): string | null {
  const dayCounts = new Map<string, number>();
  for (const day of WEEKDAYS) {
    if (week[day].length > 0) {
      const pattern = formatRanges(week[day]);
      dayCounts.set(pattern, (dayCounts.get(pattern) ?? 0) + 1);
    }
  }
  let common: string | null = null;
  for (const [pattern, count] of dayCounts) {
    if (common === null || count > (dayCounts.get(common) ?? 0)) {
      common = pattern;
    }
  }
  return common;
}

/**
 * Các ngày có giờ khác giờ chung, theo thứ tự T2 → CN. Dùng một lần khi mở form; sau đó danh sách do
 * người dùng thêm, bỏ. Cả tuần nghỉ → không có ngày đặc biệt.
 */
export function findExceptionDays(week: OpeningHours): Weekday[] {
  const common = findCommonPattern(week);
  if (common === null) {
    return [];
  }
  return WEEKDAYS.filter((day) => formatRanges(week[day]) !== common);
}

/** Giờ chung: các khung của ngày đầu tiên không phải ngày đặc biệt. */
export function getCommonRanges(
  week: OpeningHours,
  exceptionDays: readonly Weekday[],
): TimeRange[] {
  const commonDay = WEEKDAYS.find((day) => !exceptionDays.includes(day));
  return commonDay ? week[commonDay] : [];
}

/** Tuần mới, trong đó mọi ngày không phải ngày đặc biệt dùng `ranges`. */
export function applyCommonRanges(
  week: OpeningHours,
  exceptionDays: readonly Weekday[],
  ranges: readonly TimeRange[],
): OpeningHours {
  const next = { ...week };
  for (const day of WEEKDAYS) {
    if (!exceptionDays.includes(day)) {
      next[day] = ranges.map((range) => ({ ...range }));
    }
  }
  return next;
}
