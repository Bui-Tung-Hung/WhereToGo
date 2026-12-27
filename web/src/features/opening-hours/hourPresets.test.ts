import { describe, expect, it } from 'vitest';
import { HOUR_PRESETS, matchingPresetId, presetLabel } from './hourPresets';
import { ALL_DAY_RANGE, createDefaultWeek, validateWeek } from './openingHours';
import { applyCommonRanges } from './weekSchedule';

describe('hourPresets', () => {
  it('H1. đủ 4 nút, đúng giờ đã chốt', () => {
    expect(HOUR_PRESETS.map(presetLabel)).toEqual([
      'Sáng 06:00–10:00',
      'Trưa và tối 10:00–21:00',
      'Tối đến khuya 17:00–01:00',
      'Cả ngày 07:00–22:00',
    ]);
  });

  it('H1. mỗi khung là giờ hợp lệ khi áp cho cả tuần', () => {
    for (const { range } of HOUR_PRESETS) {
      expect(validateWeek(applyCommonRanges(createDefaultWeek(), [], [range]))).toBe(true);
    }
  });

  it('H2. nhận ra nút khớp đúng một khung', () => {
    expect(matchingPresetId([{ open: '17:00', close: '01:00' }])).toBe('late-night');
    expect(matchingPresetId([{ open: '07:00', close: '22:00' }])).toBe('day');
  });

  it('H2. lệch 5 phút, hai khung, nghỉ, mở 24h thì không khớp nút nào', () => {
    expect(matchingPresetId([{ open: '06:05', close: '10:00' }])).toBeNull();
    expect(
      matchingPresetId([
        { open: '06:00', close: '10:00' },
        { open: '17:00', close: '21:00' },
      ]),
    ).toBeNull();
    expect(matchingPresetId([])).toBeNull();
    expect(matchingPresetId([ALL_DAY_RANGE])).toBeNull();
  });
});
