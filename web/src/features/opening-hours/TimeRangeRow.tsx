import { IonIcon } from '@ionic/react';
import { timeOutline, trashOutline } from 'ionicons/icons';
import { RangeBar } from '../../shared/components/RangeBar';
import {
  endsToRange,
  formatBarMinutes,
  formatCloseTime,
  HOURS_BAR_BOUNDS,
  HOURS_BAR_MARKS,
  rangeToEnds,
} from './hoursBar';
import type { TimeRange } from './openingHours';

export interface TimeRangeRowProps {
  range: TimeRange;
  /** Tên khung cho trình đọc màn hình, ví dụ `"khung 1 T2"`. */
  name: string;
  /** Có nút xoá khung hay không. */
  canRemove: boolean;
  /** Chạm vào một con số giờ (để mở bánh xe chọn giờ). */
  onEditTime: (field: keyof TimeRange) => void;
  onRemove: () => void;
  onChange: (range: TimeRange) => void;
}

/** Một khung giờ: hai con số giờ chạm được, nút xoá, và thanh kéo (P13–P16 PLAN-Y1-Y3.md). */
export function TimeRangeRow({
  range,
  name,
  canRemove,
  onEditTime,
  onRemove,
  onChange,
}: TimeRangeRowProps): React.JSX.Element {
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          className="wtg-tap-target"
          aria-label={`Giờ mở cửa ${name}: ${range.open}`}
          onClick={() => onEditTime('open')}
        >
          <IonIcon icon={timeOutline} aria-hidden="true" /> {range.open}
        </button>
        <span aria-hidden="true">–</span>
        <button
          type="button"
          className="wtg-tap-target"
          aria-label={`Giờ đóng cửa ${name}: ${formatCloseTime(range)}`}
          onClick={() => onEditTime('close')}
        >
          {formatCloseTime(range)}
        </button>
        {canRemove && (
          <button
            type="button"
            className="wtg-tap-target"
            aria-label={`Xoá ${name}`}
            onClick={onRemove}
          >
            <IonIcon icon={trashOutline} aria-hidden="true" />
          </button>
        )}
      </div>
      <RangeBar
        bounds={HOURS_BAR_BOUNDS}
        ends={rangeToEnds(range)}
        formatValue={formatBarMinutes}
        label={`Giờ mở cửa và đóng cửa ${name}`}
        marks={HOURS_BAR_MARKS}
        onChange={(ends) => onChange(endsToRange(range, ends))}
      />
    </div>
  );
}
