import type { BarBounds, BarEnds } from '../range/barEnds';

/**
 * Phân khúc giá: các nút tắt để chỉnh thanh kéo giá (mục 1.1, 3.2 PLAN-Y1-Y3.md). Phân khúc KHÔNG
 * được lưu cùng quán; chỉ lưu hai con số giá.
 */
export interface PriceSegment {
  id: 'student' | 'student_rmit' | 'expensive' | 'rich' | 'luxury';
  label: string;
  /** Giá thấp nhất (VNĐ). */
  min: number;
  /** Giá cao nhất (VNĐ); `null` là không giới hạn, phải gõ giá vì thanh không vẽ được. */
  max: number | null;
}

export type PriceSegmentId = PriceSegment['id'];

/** Bước nhảy của thanh giá (VNĐ). */
export const PRICE_STEP = 1_000;

/** Thanh giá khi không chọn phân khúc nào. */
export const FULL_PRICE_BOUNDS: BarBounds = { min: 0, max: 500_000, step: PRICE_STEP };

/** Các phân khúc theo thứ tự giá tăng dần; tên do chủ app đặt. */
export const PRICE_SEGMENTS: readonly PriceSegment[] = [
  { id: 'student', label: 'Sinh viên', min: 20_000, max: 50_000 },
  { id: 'student_rmit', label: 'Sinh viên RMIT', min: 50_000, max: 100_000 },
  { id: 'expensive', label: 'Đắt', min: 100_000, max: 200_000 },
  { id: 'rich', label: 'Giàu', min: 200_000, max: 500_000 },
  { id: 'luxury', label: 'Sang', min: 500_000, max: null },
];

/** Khoảng giá có nằm trọn trong giới hạn không; giá từ trống tính là 0, giá đến trống là vô hạn. */
function isWithin(
  price: BarEnds<number | null>,
  limits: { min: number; max: number | null },
): boolean {
  const lower = price.lower ?? 0;
  const upper = price.upper ?? Infinity;
  return lower >= limits.min && upper <= (limits.max ?? Infinity);
}

/** Phân khúc đầu tiên chứa trọn khoảng giá, hoặc `null` khi không có (dùng thanh đầy đủ). */
export function findPriceSegment(price: BarEnds<number | null>): PriceSegment | null {
  return PRICE_SEGMENTS.find((segment) => isWithin(price, segment)) ?? null;
}

/**
 * Phân khúc sau khi gõ số và rời ô (P9): giữ thanh đang hiện nếu giá còn nằm trong đó, không thì
 * chọn lại theo giá.
 *
 * @param current - Phân khúc đang chọn; `null` là thanh đầy đủ.
 * @param price - Khoảng giá vừa gõ xong.
 */
export function segmentAfterTyping(
  current: PriceSegment | null,
  price: BarEnds<number | null>,
): PriceSegment | null {
  return isWithin(price, current ?? FULL_PRICE_BOUNDS) ? current : findPriceSegment(price);
}

/** Giới hạn của thanh theo phân khúc đang chọn; `null` khi phân khúc phải gõ giá ("Sang"). */
export function getPriceBounds(segment: PriceSegment | null): BarBounds | null {
  if (segment === null) {
    return FULL_PRICE_BOUNDS;
  }
  return segment.max === null ? null : { min: segment.min, max: segment.max, step: PRICE_STEP };
}

/** Khoảng giá để vẽ lên thanh; đang gõ ngược (Từ lớn hơn Đến) thì đổi chỗ hai số (P11). */
export function toPriceEnds(min: number | null, max: number | null): BarEnds<number | null> {
  if (min !== null && max !== null && min > max) {
    return { lower: max, upper: min };
  }
  return { lower: min, upper: max };
}
