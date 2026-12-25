import { describe, expect, it } from 'vitest';
import { keepUntouchedEnds, toBarValue, type BarEnds } from '../../shared/range/barEnds';
import {
  endsToRange,
  formatBarMinutes,
  formatCloseTime,
  HOURS_BAR_BOUNDS,
  rangeToEnds,
} from './hoursBar';
import { createDefaultWeek, validateWeek, type TimeRange } from './openingHours';

/** `'08:00–22:00'` → khung giờ, để bảng test dễ đọc. */
function parseRange(text: string): TimeRange {
  const [open = '', close = ''] = text.split('–');
  return { open, close };
}

/** Kéo một hoặc cả hai nút tới số phút cho trước, đi qua đúng các bước như `RangeBar`. */
function drag(range: TimeRange, moved: Partial<BarEnds>): TimeRange {
  const ends = rangeToEnds(range);
  const next = { ...toBarValue(ends, HOURS_BAR_BOUNDS), ...moved };
  return endsToRange(range, keepUntouchedEnds(ends, next, HOURS_BAR_BOUNDS));
}

describe('rangeToEnds', () => {
  it.each([
    ['08:00–22:00', 480, 1320],
    ['18:00–02:00', 1080, 1560],
    ['00:00–24:00', 0, 1440],
    ['18:00–08:00', 1080, 1920],
  ])('H1. %s → %i tới %i phút', (text, lower, upper) => {
    expect(rangeToEnds(parseRange(text))).toEqual({ lower, upper });
  });
});

/** Bảng H, mục 4 PLAN-Y1-Y3.md: khung cũ, nút được kéo tới đâu (phút), khung mới. */
const DRAG_CASES: [string, string, Partial<BarEnds>, string][] = [
  ['H2. giờ đóng tới nửa đêm', '08:00–22:00', { upper: 1440 }, '08:00–24:00'],
  ['H2. giờ đóng qua nửa đêm', '18:00–22:00', { upper: 1560 }, '18:00–02:00'],
  ['H3. giờ đóng chạm giờ mở', '08:00–22:00', { upper: 480 }, '08:00–08:15'],
  ['H4. giờ mở chạm giờ đóng', '08:00–22:00', { lower: 1320 }, '21:45–22:00'],
  ['H5. giờ mở qua nửa đêm', '18:00–02:00', { lower: 1500 }, '23:45–02:00'],
  ['H6. kéo giờ đóng quá 24 giờ', '02:00–22:00', { upper: 1800 }, '02:00–02:00'],
  ['H7. kéo giờ mở quá 24 giờ', '18:00–06:00', { lower: 120 }, '06:00–06:00'],
  ['H8. giờ đóng ngoài thanh giữ nguyên', '18:00–08:00', { lower: 1140 }, '19:00–08:00'],
  ['H9. giờ mở lẻ bước giữ nguyên', '08:05–22:00', { upper: 1260 }, '08:05–21:00'],
  ['H10. hai nút đổi vai', '08:00–22:00', { lower: 1320, upper: 1380 }, '22:00–23:00'],
];

/** Như trên, cho các khung mà nút không kéo dễ bị đổi theo (P32). */
const KEEP_CASES: [string, string, Partial<BarEnds>, string][] = [
  ['H13. giờ mở trễ hơn 23:45 giữ nguyên', '23:50–02:00', { upper: 1620 }, '23:50–03:00'],
  ['H14. chạm nút, giờ mở trễ hơn 23:45', '23:50–02:00', {}, '23:50–02:00'],
  ['H14. chạm nút, khung dưới 15 phút', '08:00–08:10', {}, '08:00–08:10'],
  ['H15. giờ đóng vượt giờ mở lẻ bước', '08:05–22:00', { lower: 360, upper: 480 }, '06:00–08:05'],
  ['H16. giờ mở vượt 02:00', '18:00–02:00', { lower: 1560, upper: 1620 }, '23:45–02:00'],
  ['H16. giờ mở vượt 24:00', '18:00–24:00', { lower: 1440, upper: 1500 }, '23:45–24:00'],
  ['H17. đổi vai vẫn đủ 15 phút', '08:10–22:00', { lower: 480, upper: 495 }, '07:55–08:10'],
  ['H18. giờ mở dừng ở 0h', '00:10–22:00', { lower: 0, upper: 15 }, '00:00–00:10'],
];

describe('endsToRange', () => {
  it.each(DRAG_CASES)('%s: %s', (_name, before, moved, after) => {
    expect(drag(parseRange(before), moved)).toEqual(parseRange(after));
  });

  it.each(DRAG_CASES)('H12. %s: kết quả hợp lệ để lưu', (_name, before, moved) => {
    const week = { ...createDefaultWeek(), mon: [drag(parseRange(before), moved)] };
    expect(validateWeek(week)).toBe(true);
  });

  it.each(KEEP_CASES)('%s: %s', (_name, before, moved, after) => {
    expect(drag(parseRange(before), moved)).toEqual(parseRange(after));
  });

  it.each(KEEP_CASES)('H19. %s: kết quả hợp lệ để lưu', (_name, before, moved) => {
    const week = { ...createDefaultWeek(), mon: [drag(parseRange(before), moved)] };
    expect(validateWeek(week)).toBe(true);
  });
});

describe('formatBarMinutes', () => {
  it('nửa đêm là 24:00, sau nửa đêm tính lại từ 0 giờ', () => {
    expect([0, 1440, 1455, 1800].map(formatBarMinutes)).toEqual([
      '00:00',
      '24:00',
      '00:15',
      '06:00',
    ]);
  });
});

describe('formatCloseTime', () => {
  it.each([
    ['18:00–02:00', '02:00 hôm sau'],
    ['08:00–22:00', '22:00'],
    ['00:00–24:00', '24:00'],
  ])('H11. %s → %s', (text, expected) => {
    expect(formatCloseTime(parseRange(text))).toBe(expected);
  });
});
