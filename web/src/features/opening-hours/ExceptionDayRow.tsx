import { IonIcon, IonLabel, IonSegment, IonSegmentButton } from '@ionic/react';
import { trashOutline } from 'ionicons/icons';
import { DayRangesEditor } from './DayRangesEditor';
import { DEFAULT_RANGE, WEEKDAY_LABELS, type TimeRange, type Weekday } from './openingHours';

export interface ExceptionDayRowProps {
  day: Weekday;
  /** Các khung của ngày này; rỗng là nghỉ. */
  ranges: TimeRange[];
  /** Giờ chung, chép sang khi chuyển từ "Nghỉ" sang "Khác giờ". */
  commonRanges: TimeRange[];
  onChange: (ranges: TimeRange[]) => void;
  /** Bỏ ngày này khỏi danh sách, dùng lại giờ chung. */
  onRemove: () => void;
}

/** Một ngày đặc biệt trong tuần: nghỉ, hoặc có giờ khác giờ chung (P21, P22 PLAN-Y1-Y3.md). */
export function ExceptionDayRow({
  day,
  ranges,
  commonRanges,
  onChange,
  onRemove,
}: ExceptionDayRowProps): React.JSX.Element {
  const label = WEEKDAY_LABELS[day];
  const isClosed = ranges.length === 0;

  function handleKindChange(kind: unknown): void {
    if (kind === 'closed') {
      onChange([]);
      return;
    }
    const source = commonRanges.length > 0 ? commonRanges : [DEFAULT_RANGE];
    onChange(source.map((range) => ({ ...range })));
  }

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <strong style={{ minWidth: 28 }}>{label}</strong>
        <IonSegment
          style={{ flex: 1 }}
          value={isClosed ? 'closed' : 'custom'}
          aria-label={`Giờ ${label}`}
          onIonChange={(event) => handleKindChange(event.detail.value)}
        >
          <IonSegmentButton value="closed">
            <IonLabel>Nghỉ</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="custom">
            <IonLabel>Khác giờ</IonLabel>
          </IonSegmentButton>
        </IonSegment>
        <button
          type="button"
          className="wtg-tap-target"
          aria-label={`Bỏ ${label}, dùng giờ chung`}
          onClick={onRemove}
        >
          <IonIcon icon={trashOutline} aria-hidden="true" />
        </button>
      </div>
      {!isClosed && <DayRangesEditor ranges={ranges} dayName={label} onChange={onChange} />}
    </div>
  );
}
