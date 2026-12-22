import { describe, expect, it } from 'vitest';
import { formatDateTime } from './dateTime';

describe('formatDateTime', () => {
  it('thời điểm giữa trưa UTC có ngày đúng', () => {
    expect(formatDateTime('2026-12-21T12:00:00.000Z')).toMatch(/^21\/12\/2026 /);
  });

  it('giờ và phút đều có 2 chữ số', () => {
    expect(formatDateTime('2026-03-05T12:07:00.000Z')).toMatch(/^05\/03\/2026 \d{2}:07$/);
  });
});
