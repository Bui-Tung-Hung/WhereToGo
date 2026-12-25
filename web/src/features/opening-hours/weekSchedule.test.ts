import { describe, expect, it } from 'vitest';
import { WEEKDAYS, type OpeningHours, type TimeRange } from './openingHours';
import { applyCommonRanges, findExceptionDays, getCommonRanges } from './weekSchedule';

const X: TimeRange[] = [{ open: '08:00', close: '22:00' }];
const Y: TimeRange[] = [{ open: '10:00', close: '20:00' }];
const CLOSED: TimeRange[] = [];

/** Tuần từ 7 danh sách khung, theo thứ tự T2 → CN (bảng W, mục 4 PLAN-Y1-Y3.md). */
function makeWeek(...days: TimeRange[][]): OpeningHours {
  const week = {} as OpeningHours;
  WEEKDAYS.forEach((day, index) => {
    week[day] = (days[index] ?? []).map((range) => ({ ...range }));
  });
  return week;
}

/** Ngày đặc biệt và giờ chung của một tuần, như lúc mở form. */
function describeWeek(week: OpeningHours): { exceptions: string[]; common: TimeRange[] } {
  const exceptions = findExceptionDays(week);
  return { exceptions, common: getCommonRanges(week, exceptions) };
}

describe('findExceptionDays và getCommonRanges', () => {
  it('W1. 7 ngày giống nhau → không có ngày đặc biệt', () => {
    const week = makeWeek(X, X, X, X, X, X, X);
    expect(describeWeek(week)).toEqual({ exceptions: [], common: X });
  });

  it('W2. nghỉ T2 → T2 là ngày đặc biệt', () => {
    const week = makeWeek(CLOSED, X, X, X, X, X, X);
    expect(describeWeek(week)).toEqual({ exceptions: ['mon'], common: X });
  });

  it('W3. chỉ mở T7, CN → giờ chung là giờ của T7, không phải "Nghỉ"', () => {
    const week = makeWeek(CLOSED, CLOSED, CLOSED, CLOSED, CLOSED, X, X);
    expect(describeWeek(week)).toEqual({
      exceptions: ['mon', 'tue', 'wed', 'thu', 'fri'],
      common: X,
    });
  });

  it('W4. hai kiểu giờ → kiểu có nhiều ngày hơn là giờ chung', () => {
    const week = makeWeek(X, X, X, X, Y, Y, Y);
    expect(describeWeek(week)).toEqual({ exceptions: ['fri', 'sat', 'sun'], common: X });
  });

  it('W5. hai kiểu bằng nhau → lấy kiểu xuất hiện trước', () => {
    const week = makeWeek(X, X, X, Y, Y, Y, CLOSED);
    expect(describeWeek(week)).toEqual({ exceptions: ['thu', 'fri', 'sat', 'sun'], common: X });
  });

  it('W6. nghỉ cả tuần → không có ngày đặc biệt, giờ chung rỗng', () => {
    const week = makeWeek(CLOSED, CLOSED, CLOSED, CLOSED, CLOSED, CLOSED, CLOSED);
    expect(describeWeek(week)).toEqual({ exceptions: [], common: [] });
  });
});

describe('applyCommonRanges', () => {
  it('W7. đổi 6 ngày, giữ ngày đặc biệt, không sửa tuần cũ', () => {
    const week = makeWeek(CLOSED, X, X, X, X, X, X);
    const next = applyCommonRanges(week, ['mon'], Y);
    expect(next).toEqual(makeWeek(CLOSED, Y, Y, Y, Y, Y, Y));
    expect(week).toEqual(makeWeek(CLOSED, X, X, X, X, X, X));
  });
});
