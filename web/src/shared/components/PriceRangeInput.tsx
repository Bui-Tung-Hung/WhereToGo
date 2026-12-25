import { IonInput, type InputCustomEvent } from '@ionic/react';
import { useState } from 'react';
import {
  findPriceSegment,
  getPriceBounds,
  PRICE_SEGMENTS,
  segmentAfterTyping,
  toPriceEnds,
  type PriceSegment,
} from '../money/priceSegments';
import { formatVnd, formatVndInput, parseVndInput } from '../money/vnd';
import { RangeBar } from './RangeBar';
import { ToggleChip } from './ToggleChip';

export interface PriceRangeValue {
  min: number | null;
  max: number | null;
}

export interface PriceRangeInputProps {
  min: number | null;
  max: number | null;
  onChange: (value: PriceRangeValue) => void;
}

/** Phân tích giá trị gõ trong ô nhập giá thành số VNĐ hoặc `null`. */
function parseFieldValue(raw: string | null | undefined): number | null {
  return parseVndInput(raw ?? '');
}

/** Định dạng số VNĐ để hiển thị lại trong ô nhập (dấu chấm ngăn cách hàng nghìn). */
function formatFieldValue(value: number | null): string {
  return value === null ? '' : formatVndInput(String(value));
}

/**
 * Nhập khoảng giá (VNĐ): hàng nút phân khúc, hai ô gõ số "Từ" / "Đến" và thanh kéo (mục 1.1
 * PLAN-Y1-Y3.md; D20 PLAN.md). Bấm phân khúc thì giá nhảy về khoảng của phân khúc đó và thanh giãn
 * ra vừa khoảng ấy; bấm lại để về thanh đầy đủ. Cả hai ô trống nghĩa là chưa rõ giá.
 *
 * Phân khúc đang chọn chỉ là trạng thái hiển thị, khởi tạo theo giá có sẵn lúc mở form.
 */
export function PriceRangeInput({ min, max, onChange }: PriceRangeInputProps): React.JSX.Element {
  const ends = toPriceEnds(min, max);
  const [segment, setSegment] = useState<PriceSegment | null>(() => findPriceSegment(ends));
  const bounds = getPriceBounds(segment);
  const isUnknown = min === null && max === null;

  function handleUnknown(): void {
    setSegment(null);
    onChange({ min: null, max: null });
  }

  function handleSegmentToggle(tapped: PriceSegment): void {
    if (tapped.id === segment?.id) {
      setSegment(null);
      return;
    }
    setSegment(tapped);
    onChange({ min: tapped.min, max: tapped.max });
  }

  function handleFieldBlur(): void {
    setSegment(segmentAfterTyping(segment, ends));
  }

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap' }}>
        <ToggleChip label="Chưa rõ giá" selected={isUnknown} onToggle={handleUnknown} />
        {PRICE_SEGMENTS.map((item) => (
          <ToggleChip
            key={item.id}
            label={item.label}
            selected={item.id === segment?.id}
            onToggle={() => handleSegmentToggle(item)}
          />
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <IonInput
          style={{ flex: 1 }}
          label="Từ"
          labelPlacement="stacked"
          inputmode="numeric"
          placeholder="Chưa rõ"
          value={formatFieldValue(min)}
          onIonInput={(event: InputCustomEvent) =>
            onChange({ min: parseFieldValue(event.detail.value), max })
          }
          onIonBlur={handleFieldBlur}
        >
          <span slot="end">₫</span>
        </IonInput>
        <IonInput
          style={{ flex: 1 }}
          label="Đến"
          labelPlacement="stacked"
          inputmode="numeric"
          placeholder="Chưa rõ"
          value={formatFieldValue(max)}
          onIonInput={(event: InputCustomEvent) =>
            onChange({ min, max: parseFieldValue(event.detail.value) })
          }
          onIonBlur={handleFieldBlur}
        >
          <span slot="end">₫</span>
        </IonInput>
      </div>

      {bounds ? (
        <RangeBar
          bounds={bounds}
          ends={ends}
          formatValue={formatFieldValue}
          label="Khoảng giá"
          marks={[
            { value: bounds.min, label: formatVnd(bounds.min) },
            { value: bounds.max, label: formatVnd(bounds.max) },
          ]}
          muted={isUnknown}
          onChange={({ lower, upper }) => onChange({ min: lower, max: upper })}
        />
      ) : (
        <p className="wtg-caption">Trên 500.000 ₫: gõ giá vào ô Từ và Đến.</p>
      )}
    </div>
  );
}
