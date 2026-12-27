import { describe, expect, it } from 'vitest';
import {
  HOUR_PRESETS,
  presetHours,
  presetLabel,
  selectedPresetIds,
  type HourPresetId,
} from './hourPresets';
import { ALL_DAY_RANGE, createDefaultWeek, formatRanges, validateWeek } from './openingHours';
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

  it.each<[HourPresetId[], string]>([
    [['morning', 'lunch-dinner'], '06:00–21:00'],
    [['morning', 'late-night'], '06:00–10:00, 17:00–01:00'],
    [['lunch-dinner', 'late-night'], '10:00–01:00'],
    [['morning', 'lunch-dinner', 'late-night'], '06:00–01:00'],
    [['day', 'morning'], '06:00–22:00'],
    [['day', 'late-night'], '07:00–01:00'],
    [['day', 'morning', 'late-night'], '06:00–01:00'],
    [['day', 'lunch-dinner'], '07:00–22:00'],
  ])('H5. chọn %j thì giờ là %s, bấm theo thứ tự nào cũng vậy', (ids, expected) => {
    expect(formatRanges(presetHours(ids))).toBe(expected);
    expect(formatRanges(presetHours([...ids].reverse()))).toBe(expected);
  });

  it('H5. không chọn nút nào thì rỗng', () => {
    expect(presetHours([])).toEqual([]);
  });

  it('H5. cả 15 cách kết hợp đều là giờ lưu được', () => {
    const ids = HOUR_PRESETS.map((preset) => preset.id);
    for (let mask = 1; mask < 2 ** ids.length; mask += 1) {
      const chosen = ids.filter((_, index) => mask & (1 << index));
      expect(validateWeek(applyCommonRanges(createDefaultWeek(), [], presetHours(chosen)))).toBe(
        true,
      );
    }
  });

  it('H6. nhận ra các nút từ giờ đang có', () => {
    expect(selectedPresetIds([{ open: '17:00', close: '01:00' }], [])).toEqual(['late-night']);
    expect(selectedPresetIds([{ open: '10:00', close: '01:00' }], [])).toEqual([
      'lunch-dinner',
      'late-night',
    ]);
  });

  it('H6. hai khung nằm ngược thứ tự vẫn nhận ra', () => {
    const ranges = [
      { open: '17:00', close: '01:00' },
      { open: '06:00', close: '10:00' },
    ];

    expect(selectedPresetIds(ranges, [])).toEqual(['morning', 'late-night']);
    expect(ranges[0]?.open).toBe('17:00');
  });

  it.each<[HourPresetId[]]>([[['day', 'lunch-dinner']], [['day', 'morning', 'late-night']]])(
    'H6. nhiều cách cho cùng một giờ thì giữ đúng các nút đã bấm: %j',
    (pressed) => {
      expect(selectedPresetIds(presetHours(pressed), pressed)).toEqual(pressed);
    },
  );

  it('H6. các nút đã bấm không còn khớp thì lấy cách ít nút nhất', () => {
    expect(selectedPresetIds([{ open: '07:00', close: '22:00' }], ['morning'])).toEqual(['day']);
    expect(selectedPresetIds([{ open: '06:00', close: '01:00' }], [])).toEqual([
      'morning',
      'lunch-dinner',
      'late-night',
    ]);
  });

  it('H6. lệch 5 phút, nghỉ, mở 24h, 08:00–22:00 thì không có nút nào', () => {
    expect(selectedPresetIds([{ open: '06:05', close: '10:00' }], ['morning'])).toEqual([]);
    expect(selectedPresetIds([], ['morning'])).toEqual([]);
    expect(selectedPresetIds([ALL_DAY_RANGE], [])).toEqual([]);
    expect(selectedPresetIds([{ open: '08:00', close: '22:00' }], [])).toEqual([]);
  });
});
