import { describe, expect, it } from 'vitest';
import {
  findPriceSegment,
  PRICE_SEGMENTS,
  segmentAfterTyping,
  toPriceEnds,
  type PriceSegment,
  type PriceSegmentId,
} from './priceSegments';

/** Bảng S, mục 4 PLAN-Y1-Y3.md. Giá ghi theo nghìn đồng cho dễ đọc; `null` là ô trống. */
function price(
  min: number | null,
  max: number | null,
): { lower: number | null; upper: number | null } {
  return {
    lower: min === null ? null : min * 1_000,
    upper: max === null ? null : max * 1_000,
  };
}

function segment(id: PriceSegmentId): PriceSegment {
  const found = PRICE_SEGMENTS.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Không có phân khúc ${id}`);
  }
  return found;
}

describe('findPriceSegment', () => {
  it.each<[number | null, number | null, PriceSegmentId | null]>([
    [20, 50, 'student'],
    [25, 40, 'student'],
    [50, 100, 'student_rmit'],
    [60, 80, 'student_rmit'],
    [50, 50, 'student'],
    [30, 150, null],
    [0, 20, null],
    [null, null, null],
    [null, 30, null],
    [30, null, null],
    [300, 800, null],
    [500, null, 'luxury'],
    [600, 800, 'luxury'],
  ])('S1–S5. từ %s đến %s (nghìn) → %s', (min, max, expected) => {
    expect(findPriceSegment(price(min, max))?.id ?? null).toBe(expected);
  });
});

describe('segmentAfterTyping', () => {
  it('S6. giá còn nằm trong phân khúc đang chọn thì giữ phân khúc', () => {
    expect(segmentAfterTyping(segment('student'), price(25, 45))?.id).toBe('student');
  });

  it('S7. giá ra ngoài phân khúc đang chọn thì chọn lại theo giá', () => {
    expect(segmentAfterTyping(segment('student'), price(60, 80))?.id).toBe('student_rmit');
  });

  it('S8. đang dùng thanh đầy đủ thì không tự nhảy vào phân khúc', () => {
    expect(segmentAfterTyping(null, price(30, 40))).toBeNull();
  });

  it('S9. giá trên 500 nghìn thì chuyển sang "Sang"', () => {
    expect(segmentAfterTyping(null, price(600, 800))?.id).toBe('luxury');
  });
});

describe('toPriceEnds', () => {
  it('S10. gõ ngược thì đổi chỗ hai số', () => {
    expect(toPriceEnds(100_000, 50_000)).toEqual({ lower: 50_000, upper: 100_000 });
  });

  it('gõ đúng chiều hoặc còn ô trống thì giữ nguyên', () => {
    expect(toPriceEnds(50_000, 100_000)).toEqual({ lower: 50_000, upper: 100_000 });
    expect(toPriceEnds(100_000, null)).toEqual({ lower: 100_000, upper: null });
  });
});
