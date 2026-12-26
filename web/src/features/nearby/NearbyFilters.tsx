import { IonSelect, IonSelectOption, IonToolbar, type SelectCustomEvent } from '@ionic/react';
import {
  PRICE_SEGMENTS,
  segmentOptionLabel,
  type PriceSegment,
} from '../../shared/money/priceSegments';
import { CategoryFilterBar } from '../categories/CategoryFilterBar';

export interface NearbyFiltersProps {
  /** Phân khúc giá đang lọc; `null` là mọi giá. */
  priceSegment: PriceSegment | null;
  onPriceSegmentChange: (segment: PriceSegment | null) => void;
  /** Nhóm đang lọc; `null` là mọi nhóm. */
  categoryId: string | null;
  onCategoryChange: (categoryId: string | null) => void;
}

/** Giá trị của lựa chọn "Mọi giá" trong `IonSelect`. */
const ANY_PRICE = 'any';
const ANY_PRICE_LABEL = 'Mọi giá';

/** Hàng lọc của trang Gần tôi, dùng chung cho bản đồ và danh sách (P11 PLAN-Y4.md). */
export function NearbyFilters({
  priceSegment,
  onPriceSegmentChange,
  categoryId,
  onCategoryChange,
}: NearbyFiltersProps): React.JSX.Element {
  function handlePriceChange(event: SelectCustomEvent<string>): void {
    onPriceSegmentChange(PRICE_SEGMENTS.find(({ id }) => id === event.detail.value) ?? null);
  }

  return (
    <IonToolbar className="wtg-nearby-filters">
      <div className="wtg-nearby-filters__row">
        <IonSelect
          className="wtg-nearby-filters__price"
          interface="action-sheet"
          interfaceOptions={{ header: 'Tầm giá' }}
          cancelText="Huỷ"
          aria-label="Tầm giá"
          value={priceSegment?.id ?? ANY_PRICE}
          selectedText={priceSegment?.label ?? ANY_PRICE_LABEL}
          onIonChange={handlePriceChange}
        >
          <IonSelectOption value={ANY_PRICE}>{ANY_PRICE_LABEL}</IonSelectOption>
          {PRICE_SEGMENTS.map((segment) => (
            <IonSelectOption key={segment.id} value={segment.id}>
              {segmentOptionLabel(segment)}
            </IonSelectOption>
          ))}
        </IonSelect>
        <CategoryFilterBar selected={categoryId} onChange={onCategoryChange} />
      </div>
    </IonToolbar>
  );
}
