import { IonRange, type RangeCustomEvent } from '@ionic/react';
import { useEffect, useReducer, useRef } from 'react';
import { keepUntouchedEnds, toBarValue, type BarBounds, type BarEnds } from '../range/barEnds';
import './rangeBar.css';

/** Một nhãn dưới thanh. */
export interface RangeBarMark {
  /** Vị trí trên thanh, cùng đơn vị với `bounds`. */
  value: number;
  label: string;
  /** Vẽ thêm vạch đứng cắt ngang thanh tại vị trí này. */
  hasLine?: boolean;
  /** Vẽ ở hàng thứ hai, dùng khi hàng đầu không đủ chỗ (P30). */
  isBelow?: boolean;
}

/** Class của một nhãn theo cách vẽ; `undefined` khi là nhãn thường. */
function getMarkClassName({ hasLine, isBelow }: RangeBarMark): string | undefined {
  const classNames = [
    hasLine && 'wtg-range-bar__mark--line',
    isBelow && 'wtg-range-bar__mark--below',
  ].filter(Boolean);
  return classNames.join(' ') || undefined;
}

export interface RangeBarProps<T extends number | null> {
  bounds: BarBounds;
  /** Khoảng đang chọn; `null` là đầu chưa có giá trị (vẽ ở mép thanh). */
  ends: BarEnds<T>;
  /** Chữ trong bong bóng hiện trên nút đang kéo. */
  formatValue: (value: number) => string;
  /** Tên thanh cho trình đọc màn hình. */
  label: string;
  /** Nhãn dưới thanh, xếp từ trái sang phải. */
  marks: readonly RangeBarMark[];
  /** Tô xám khi chưa có giá trị nào. */
  muted?: boolean;
  /** Gọi khi thả tay. Đầu nào không được kéo thì giữ nguyên giá trị đang có. */
  onChange: (ends: BarEnds<T | number>) => void;
}

/**
 * Thanh kéo hai nút dùng chung cho giá và giờ mở cửa (mục 2, 3.1 PLAN-Y1-Y3.md).
 *
 * Chỉ nghe `ionChange`: `ionInput` của `IonRange` phát cả khi code đổi giá trị, nên sẽ ghi đè số
 * người dùng vừa gõ bằng số đã làm tròn để vẽ.
 */
export function RangeBar<T extends number | null>({
  bounds,
  ends,
  formatValue,
  label,
  marks,
  muted = false,
  onChange,
}: RangeBarProps<T>): React.JSX.Element {
  // Nơi gọi có thể sửa kết quả về đúng giá trị cũ; khi đó không có gì đổi để React vẽ lại, còn nút
  // kéo thì đang nằm sai chỗ. Tự vẽ lại sau mỗi lần thả tay để đưa nút về đúng chỗ.
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Ionic coi cú kéo bắt đầu gần mép trái là "quay lại trang trước" và ưu tiên nó hơn thanh kéo, nên
  // nút ở đầu thanh không kéo được (P31). Giữ cú chạm lại trong thanh để Ionic không nhận được.
  // Phải dùng listener gốc: `onTouchStart` của React nghe ở gốc trang, chạy sau Ionic.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }
    const keepInside = (event: Event): void => event.stopPropagation();
    container.addEventListener('touchstart', keepInside, { passive: true });
    container.addEventListener('mousedown', keepInside);
    return () => {
      container.removeEventListener('touchstart', keepInside);
      container.removeEventListener('mousedown', keepInside);
    };
  }, []);

  const marksClassName = marks.some((mark) => mark.isBelow)
    ? 'wtg-range-bar__marks wtg-range-bar__marks--two-rows'
    : 'wtg-range-bar__marks';

  function handleChange(event: RangeCustomEvent): void {
    const { value } = event.detail;
    if (typeof value === 'number') {
      return;
    }
    onChange(keepUntouchedEnds(ends, value, bounds));
    redraw();
  }

  return (
    <div className="wtg-range-bar" ref={containerRef}>
      <IonRange
        aria-label={label}
        dualKnobs
        pin
        pinFormatter={formatValue}
        min={bounds.min}
        max={bounds.max}
        step={bounds.step}
        color={muted ? 'medium' : 'primary'}
        value={toBarValue(ends, bounds)}
        onIonChange={handleChange}
      />
      <div className={marksClassName} aria-hidden="true">
        {marks.map((mark) => (
          <span
            key={mark.value}
            className={getMarkClassName(mark)}
            style={{ left: `${((mark.value - bounds.min) / (bounds.max - bounds.min)) * 100}%` }}
          >
            {mark.label}
          </span>
        ))}
      </div>
    </div>
  );
}
