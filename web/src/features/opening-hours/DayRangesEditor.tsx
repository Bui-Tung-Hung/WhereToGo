import { IonButton, IonIcon } from '@ionic/react';
import { addOutline } from 'ionicons/icons';
import { useState } from 'react';
import { ToggleChip } from '../../shared/components/ToggleChip';
import {
  ALL_DAY_RANGE,
  DEFAULT_RANGE,
  isAllDay,
  MAX_RANGES_PER_DAY,
  suggestNextRange,
  type TimeRange,
} from './openingHours';
import { TimeRangeRow } from './TimeRangeRow';
import { TimeWheelSheet } from './TimeWheelSheet';

export interface DayRangesEditorProps {
  ranges: TimeRange[];
  /** Tên ngày hoặc nhóm ngày cho trình đọc màn hình, ví dụ `"T2"`, `"cả tuần"`. */
  dayName: string;
  onChange: (ranges: TimeRange[]) => void;
}

/** Con số giờ đang sửa bằng bánh xe. */
interface EditingTarget {
  index: number;
  field: keyof TimeRange;
}

/**
 * Sửa các khung giờ của giờ chung hoặc của một ngày (P14, P18, P19 PLAN-Y1-Y3.md): mỗi khung một
 * thanh kéo, tối đa 3 khung, nút bật/tắt "Mở 24h". Chạm vào con số thì mở `TimeWheelSheet`.
 */
export function DayRangesEditor({
  ranges,
  dayName,
  onChange,
}: DayRangesEditorProps): React.JSX.Element {
  const [editing, setEditing] = useState<EditingTarget | null>(null);
  const isOpenAllDay = isAllDay(ranges);
  const editingRange = editing ? ranges[editing.index] : undefined;
  const editingValue = editing && editingRange ? editingRange[editing.field] : DEFAULT_RANGE.open;

  function replaceRange(index: number, range: TimeRange): void {
    onChange(ranges.map((item, i) => (i === index ? range : item)));
  }

  function handleTimeConfirm(time: string): void {
    if (editing && editingRange) {
      replaceRange(editing.index, { ...editingRange, [editing.field]: time });
    }
    setEditing(null);
  }

  return (
    <>
      {ranges.length === 0 && <p className="wtg-caption">Nghỉ cả tuần</p>}

      {!isOpenAllDay &&
        ranges.map((range, index) => (
          <TimeRangeRow
            key={index}
            range={range}
            name={`khung ${index + 1} ${dayName}`}
            canRemove={ranges.length > 1}
            onEditTime={(field) => setEditing({ index, field })}
            onRemove={() => onChange(ranges.filter((_, i) => i !== index))}
            onChange={(next) => replaceRange(index, next)}
          />
        ))}

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', marginTop: 4 }}>
        <ToggleChip
          label="Mở 24h"
          selected={isOpenAllDay}
          onToggle={() => onChange([{ ...(isOpenAllDay ? DEFAULT_RANGE : ALL_DAY_RANGE) }])}
        />
        {!isOpenAllDay && (
          <IonButton
            className="wtg-tap-target"
            fill="clear"
            size="small"
            disabled={ranges.length >= MAX_RANGES_PER_DAY}
            onClick={() => onChange([...ranges, suggestNextRange(ranges)])}
          >
            <IonIcon icon={addOutline} slot="start" aria-hidden="true" />
            Thêm khung
          </IonButton>
        )}
      </div>

      <TimeWheelSheet
        key={editing ? `${editing.index}-${editing.field}` : 'none'}
        isOpen={editing !== null}
        value={editingValue}
        allowEndOfDay={editing?.field === 'close'}
        onConfirm={handleTimeConfirm}
        onDismiss={() => setEditing(null)}
      />
    </>
  );
}
