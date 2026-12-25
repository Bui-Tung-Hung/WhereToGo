import { describe, expect, it } from 'vitest';
import { keepUntouchedEnds, toBarValue, type BarBounds } from './barEnds';

/** Thanh giá đầy đủ và thanh của một phân khúc (bảng B, mục 4 PLAN-Y1-Y3.md). */
const FULL: BarBounds = { min: 0, max: 500_000, step: 1_000 };
const SEGMENT: BarBounds = { min: 20_000, max: 50_000, step: 1_000 };

describe('toBarValue', () => {
  it('B1. số lẻ được làm tròn về nấc gần nhất', () => {
    expect(toBarValue({ lower: 25_500, upper: 80_000 }, FULL).lower).toBe(26_000);
  });

  it('B2. số ngoài thanh vẽ ở mép thanh', () => {
    expect(toBarValue({ lower: 20, upper: 800_000 }, FULL)).toEqual({ lower: 0, upper: 500_000 });
  });

  it('B3. hai đầu trống vẽ ở hai mép thanh', () => {
    expect(toBarValue({ lower: null, upper: null }, FULL)).toEqual({ lower: 0, upper: 500_000 });
  });

  it('B8. thanh không bắt đầu từ 0: số nhỏ hơn vẽ ở mép trái', () => {
    expect(toBarValue({ lower: 10_000, upper: 30_000 }, SEGMENT)).toEqual({
      lower: 20_000,
      upper: 30_000,
    });
  });
});

describe('keepUntouchedEnds', () => {
  it('B4. chỉ kéo nút phải thì số lẻ ở nút trái giữ nguyên', () => {
    const next = keepUntouchedEnds(
      { lower: 25_500, upper: 80_000 },
      { lower: 26_000, upper: 90_000 },
      FULL,
    );
    expect(next).toEqual({ lower: 25_500, upper: 90_000 });
  });

  it('B5. chỉ kéo nút trái thì số ngoài thanh ở nút phải giữ nguyên', () => {
    const next = keepUntouchedEnds(
      { lower: 300_000, upper: 800_000 },
      { lower: 250_000, upper: 500_000 },
      FULL,
    );
    expect(next).toEqual({ lower: 250_000, upper: 800_000 });
  });

  it('B6. đầu trống không được kéo thì vẫn trống', () => {
    const next = keepUntouchedEnds({ lower: null, upper: null }, { lower: 0, upper: 80_000 }, FULL);
    expect(next).toEqual({ lower: null, upper: 80_000 });
  });

  it('B7. kéo nút trái vượt qua nút phải thì hai nút đổi vai', () => {
    const next = keepUntouchedEnds(
      { lower: 20_000, upper: 50_000 },
      { lower: 50_000, upper: 60_000 },
      FULL,
    );
    expect(next).toEqual({ lower: 50_000, upper: 60_000 });
  });
});
