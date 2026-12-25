import type { BarBounds, BarEnds } from '../../shared/range/barEnds';
import { minutesToTime, timeToMinutes, toMinuteInterval, type TimeRange } from './openingHours';

/**
 * Quy đổi giữa một khung giờ và thanh kéo giờ (P13–P16 PLAN-Y1-Y3.md): hàm thuần.
 *
 * Thanh chạy theo phút, từ 0h tới 6h sáng hôm sau, nên khung qua đêm kéo như khung thường: giờ đóng
 * sau nửa đêm là số phút lớn hơn 1440.
 */

const MINUTES_PER_DAY = 24 * 60;
/** Khung ngắn nhất kéo được (phút). */
const MIN_RANGE_MINUTES = 15;
/** Giờ mở cửa trễ nhất kéo được: 23:45. */
const MAX_OPEN_MINUTES = MINUTES_PER_DAY - MIN_RANGE_MINUTES;
const NEXT_DAY_SUFFIX = 'hôm sau';

/** Thanh giờ: 0h → 6h sáng hôm sau, bước 15 phút. */
export const HOURS_BAR_BOUNDS: BarBounds = { min: 0, max: 30 * 60, step: 15 };

/** Nhãn dưới thanh giờ; vạch đứng ở nửa đêm, "hôm sau" nằm ở hàng dưới vì hàng đầu không đủ chỗ. */
export const HOURS_BAR_MARKS = [
  { value: 0, label: '0h' },
  { value: 6 * 60, label: '6h' },
  { value: 12 * 60, label: '12h' },
  { value: 18 * 60, label: '18h' },
  { value: MINUTES_PER_DAY, label: '24h', hasLine: true },
  { value: 27 * 60, label: NEXT_DAY_SUFFIX, isBelow: true },
  { value: 30 * 60, label: '6h' },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Số phút trên thanh → giờ đồng hồ, ví dụ 1560 → `'02:00'`; đúng nửa đêm là `'24:00'`. */
export function formatBarMinutes(minutes: number): string {
  return minutesToTime(minutes > MINUTES_PER_DAY ? minutes - MINUTES_PER_DAY : minutes);
}

/** Khung giờ → hai đầu của thanh, tính bằng phút (đóng sau nửa đêm thì cộng thêm 1440). */
export function rangeToEnds(range: TimeRange): BarEnds {
  const { start, end } = toMinuteInterval(range);
  return { lower: start, upper: end };
}

/**
 * Khung giờ mới sau khi kéo. Nút vừa kéo dừng ở giới hạn: khung dài từ 15 phút tới 24 giờ, giờ mở
 * trễ nhất 23:45 (P16). Dài hơn 24 giờ thì định dạng `open`/`close` không ghi được.
 *
 * @param current - Khung trước khi kéo, để biết nút nào vừa được kéo.
 * @param next - Hai đầu mới (phút); đầu không kéo bằng đúng giá trị cũ.
 */
export function endsToRange(current: TimeRange, next: BarEnds): TimeRange {
  let open = Math.min(next.lower, MAX_OPEN_MINUTES);
  let close = next.upper;
  if (close !== rangeToEnds(current).upper) {
    close = clamp(close, open + MIN_RANGE_MINUTES, open + MINUTES_PER_DAY);
  } else {
    open = clamp(open, close - MINUTES_PER_DAY, close - MIN_RANGE_MINUTES);
  }
  return { open: minutesToTime(open), close: formatBarMinutes(close) };
}

/** Giờ đóng cửa để hiển thị; đóng sau nửa đêm thì thêm "hôm sau". */
export function formatCloseTime(range: TimeRange): string {
  const isNextDay = timeToMinutes(range.close) <= timeToMinutes(range.open);
  return isNextDay ? `${range.close} ${NEXT_DAY_SUFFIX}` : range.close;
}
