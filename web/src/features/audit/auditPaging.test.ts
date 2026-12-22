import { describe, expect, it } from 'vitest';
import { getNextAuditCursor } from './auditPaging';

/** Một trang `count` dòng, id giảm dần từ `firstId`. */
function makePage(firstId: number, count: number): { id: number }[] {
  return Array.from({ length: count }, (_, index) => ({ id: firstId - index }));
}

describe('getNextAuditCursor', () => {
  it('trang đủ 50 dòng thì trả id của dòng cuối', () => {
    expect(getNextAuditCursor(makePage(120, 50), 50)).toBe(71);
  });

  it('trang 49 dòng thì hết', () => {
    expect(getNextAuditCursor(makePage(49, 49), 50)).toBeUndefined();
  });

  it('trang rỗng thì hết', () => {
    expect(getNextAuditCursor([], 50)).toBeUndefined();
  });
});
