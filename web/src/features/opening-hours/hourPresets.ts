import { formatBarMinutes } from './hoursBar';
import {
  formatRanges,
  minutesToTime,
  timeToMinutes,
  toMinuteInterval,
  type TimeRange,
} from './openingHours';

/** Một giờ mở cửa hay gặp, chọn nhanh bằng một nút trong form. */
export interface HourPreset {
  id: 'morning' | 'lunch-dinner' | 'late-night' | 'day';
  name: string;
  range: TimeRange;
}

export type HourPresetId = HourPreset['id'];

/** Bốn nút chọn nhanh, theo thứ tự hiện trên form (P2 PLAN-Y11.md). */
export const HOUR_PRESETS: readonly HourPreset[] = [
  { id: 'morning', name: 'Sáng', range: { open: '06:00', close: '10:00' } },
  { id: 'lunch-dinner', name: 'Trưa và tối', range: { open: '10:00', close: '21:00' } },
  { id: 'late-night', name: 'Tối đến khuya', range: { open: '17:00', close: '01:00' } },
  { id: 'day', name: 'Cả ngày', range: { open: '07:00', close: '22:00' } },
];

/** Chữ trên nút, có ghi giờ để không nhầm "Cả ngày" với "Mở 24h": `"Sáng 06:00–10:00"`. */
export function presetLabel(preset: HourPreset): string {
  return `${preset.name} ${formatRanges([preset.range])}`;
}

/**
 * Giờ mở cửa khi chọn các nút này (P43 PLAN-Y11.md): xếp theo giờ mở, hai khung chồng hoặc nối nhau thì
 * gộp thành một, vì app không cho lưu các khung chồng nhau. Không chọn nút nào thì rỗng.
 */
export function presetHours(ids: readonly HourPresetId[]): TimeRange[] {
  const intervals = HOUR_PRESETS.filter(({ id }) => ids.includes(id))
    .map(({ range }) => toMinuteInterval(range))
    .sort((a, b) => a.start - b.start);

  const merged: { start: number; end: number }[] = [];
  for (const interval of intervals) {
    const last = merged.at(-1);
    if (last && interval.start <= last.end) {
      last.end = Math.max(last.end, interval.end);
    } else {
      merged.push(interval);
    }
  }
  return merged.map(({ start, end }) => ({
    open: minutesToTime(start),
    close: formatBarMinutes(end),
  }));
}

/** Mọi cách chọn ít nhất một nút: ít nút đứng trước, bằng nhau thì theo thứ tự nút. */
function listCombinations(): HourPresetId[][] {
  return HOUR_PRESETS.reduce<HourPresetId[][]>(
    (found, { id }) => [...found, ...found.map((ids) => [...ids, id])],
    [[]],
  )
    .slice(1)
    .sort((a, b) => a.length - b.length);
}

const PRESET_COMBINATIONS = listCombinations().map((ids) => ({
  ids,
  hours: formatRanges(presetHours(ids)),
}));

/**
 * Các nút đang được chọn ứng với giờ này; giờ không do các nút tạo ra thì rỗng (P45, P46 PLAN-Y11.md).
 *
 * @param ranges - Các khung giờ hiện tại, theo thứ tự bất kỳ.
 * @param pressedIds - Các nút người dùng vừa bấm. Nhiều cách chọn có thể cho cùng một giờ, nên còn khớp
 *   thì giữ đúng các nút này; không khớp thì lấy cách ít nút nhất.
 */
export function selectedPresetIds(
  ranges: readonly TimeRange[],
  pressedIds: readonly HourPresetId[],
): readonly HourPresetId[] {
  const sorted = [...ranges].sort((a, b) => timeToMinutes(a.open) - timeToMinutes(b.open));
  const hours = formatRanges(sorted);
  if (formatRanges(presetHours(pressedIds)) === hours) {
    return pressedIds;
  }
  return PRESET_COMBINATIONS.find((combination) => combination.hours === hours)?.ids ?? [];
}
