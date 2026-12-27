import { IonButton, IonIcon, IonItem, IonLabel, IonToggle, useIonActionSheet } from '@ionic/react';
import { addOutline } from 'ionicons/icons';
import { useEffect, useRef, useState } from 'react';
import { ToggleChip } from '../../shared/components/ToggleChip';
import { DayRangesEditor } from './DayRangesEditor';
import { ExceptionDayRow } from './ExceptionDayRow';
import {
  HOUR_PRESETS,
  presetHours,
  presetLabel,
  selectedPresetIds,
  type HourPresetId,
} from './hourPresets';
import {
  createDefaultWeek,
  WEEKDAYS,
  WEEKDAY_LABELS,
  type OpeningHours,
  type TimeRange,
  type Weekday,
} from './openingHours';
import { applyCommonRanges, findExceptionDays, getCommonRanges } from './weekSchedule';

export interface OpeningHoursEditorProps {
  /** `null` nghĩa là "chưa rõ giờ". */
  value: OpeningHours | null;
  onChange: (value: OpeningHours | null) => void;
}

/** Luôn còn ít nhất một ngày dùng giờ chung. */
const MAX_EXCEPTION_DAYS = WEEKDAYS.length - 1;

/**
 * Sửa giờ mở cửa cả tuần (mục 1.2 PLAN-Y1-Y3.md): công tắc "Chưa rõ giờ", các nút chọn giờ nhanh, một
 * giờ chung, và danh sách ngày đặc biệt (khác giờ hoặc nghỉ), mỗi lần thêm một ngày. Nút chọn nhanh chọn
 * được nhiều, chỉ đặt giờ chung, ngày đặc biệt giữ nguyên (P3, P43–P46 PLAN-Y11.md).
 *
 * `value` vẫn là tuần đủ 7 ngày và là nguồn duy nhất về giờ. Danh sách ngày đặc biệt chỉ lấy từ dữ
 * liệu lúc mở form rồi do người dùng thêm, bỏ: tính lại mỗi lần sửa thì giờ chung có thể tự đổi
 * sang kiểu khác khi đang sửa dở.
 */
export function OpeningHoursEditor({
  value,
  onChange,
}: OpeningHoursEditorProps): React.JSX.Element {
  // Nhớ tuần cụ thể gần nhất để khi tắt "Chưa rõ giờ" không mất dữ liệu đã nhập.
  const lastKnownWeek = useRef<OpeningHours>(value ?? createDefaultWeek());
  useEffect(() => {
    if (value) {
      lastKnownWeek.current = value;
    }
  }, [value]);
  const [exceptionDays, setExceptionDays] = useState<Weekday[]>(() =>
    value ? findExceptionDays(value) : [],
  );
  const [presentActionSheet] = useIonActionSheet();
  // Chỉ để biết đã bấm nút nào khi nhiều cách chọn cho cùng một giờ; giờ vẫn lấy từ `value`.
  const [pressedIds, setPressedIds] = useState<readonly HourPresetId[]>([]);
  const selectedIds = value
    ? selectedPresetIds(getCommonRanges(value, exceptionDays), pressedIds)
    : [];

  /** Thêm hoặc bỏ một nút; bỏ nút cuối cùng thì về "chưa rõ giờ" (P44). */
  function togglePreset(id: HourPresetId): void {
    const nextIds = selectedIds.includes(id)
      ? selectedIds.filter((selectedId) => selectedId !== id)
      : [...selectedIds, id];
    setPressedIds(nextIds);
    onChange(
      nextIds.length > 0
        ? applyCommonRanges(value ?? lastKnownWeek.current, exceptionDays, presetHours(nextIds))
        : null,
    );
  }

  function renderWeek(week: OpeningHours): React.JSX.Element {
    const commonRanges = getCommonRanges(week, exceptionDays);
    const hasExceptions = exceptionDays.length > 0;

    function setDayRanges(day: Weekday, ranges: TimeRange[]): void {
      onChange({ ...week, [day]: ranges });
    }

    function addExceptionDay(day: Weekday): void {
      setExceptionDays(WEEKDAYS.filter((item) => item === day || exceptionDays.includes(item)));
      setDayRanges(day, []);
    }

    function removeExceptionDay(day: Weekday): void {
      const remaining = exceptionDays.filter((item) => item !== day);
      setExceptionDays(remaining);
      onChange(applyCommonRanges(week, remaining, commonRanges));
    }

    function openDayPicker(): void {
      void presentActionSheet({
        header: 'Chọn ngày khác giờ hoặc nghỉ',
        buttons: [
          ...WEEKDAYS.filter((day) => !exceptionDays.includes(day)).map((day) => ({
            text: WEEKDAY_LABELS[day],
            handler: () => addExceptionDay(day),
          })),
          { text: 'Huỷ', role: 'cancel' },
        ],
      });
    }

    return (
      <>
        <strong>{hasExceptions ? 'Các ngày còn lại' : 'Cả tuần'}</strong>
        <DayRangesEditor
          ranges={commonRanges}
          dayName={hasExceptions ? 'các ngày còn lại' : 'cả tuần'}
          onChange={(ranges) => onChange(applyCommonRanges(week, exceptionDays, ranges))}
        />

        {exceptionDays.map((day) => (
          <ExceptionDayRow
            key={day}
            day={day}
            ranges={week[day]}
            commonRanges={commonRanges}
            onChange={(ranges) => setDayRanges(day, ranges)}
            onRemove={() => removeExceptionDay(day)}
          />
        ))}

        <IonButton
          className="wtg-tap-target"
          style={{ marginTop: 16 }}
          fill="outline"
          size="small"
          disabled={exceptionDays.length >= MAX_EXCEPTION_DAYS}
          onClick={openDayPicker}
        >
          <IonIcon icon={addOutline} slot="start" aria-hidden="true" />
          Ngày khác giờ / nghỉ
        </IonButton>
      </>
    );
  }

  return (
    <div className="wtg-group">
      <p className="wtg-group-title">Giờ mở cửa</p>

      <IonItem lines="none">
        <IonLabel>Chưa rõ giờ</IonLabel>
        <IonToggle
          checked={value === null}
          onIonChange={(event) => onChange(event.detail.checked ? null : lastKnownWeek.current)}
          aria-label="Chưa rõ giờ mở cửa"
        />
      </IonItem>

      <div
        role="group"
        aria-label="Chọn giờ nhanh, chọn được nhiều"
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}
      >
        {HOUR_PRESETS.map((preset) => (
          <ToggleChip
            key={preset.id}
            label={presetLabel(preset)}
            selected={selectedIds.includes(preset.id)}
            onToggle={() => togglePreset(preset.id)}
          />
        ))}
      </div>

      {value && renderWeek(value)}
    </div>
  );
}
