import { formatRanges, type TimeRange } from './openingHours';

/** Một giờ mở cửa hay gặp, chọn nhanh bằng một nút trong form. */
export interface HourPreset {
  id: 'morning' | 'lunch-dinner' | 'late-night' | 'day';
  name: string;
  range: TimeRange;
}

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

/** Nút khớp đúng với các khung giờ này; không có nút nào khớp thì `null`. */
export function matchingPresetId(ranges: readonly TimeRange[]): HourPreset['id'] | null {
  const [only] = ranges;
  if (!only || ranges.length > 1) {
    return null;
  }
  const preset = HOUR_PRESETS.find(
    ({ range }) => range.open === only.open && range.close === only.close,
  );
  return preset?.id ?? null;
}
