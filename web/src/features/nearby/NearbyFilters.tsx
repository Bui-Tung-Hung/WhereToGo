import { IonToolbar } from '@ionic/react';
import { CategoryFilterBar } from '../categories/CategoryFilterBar';
import { FacetFilterBar } from '../facet-filter/FacetFilterBar';

export interface NearbyFiltersProps {
  /** Nhóm đang lọc; `null` là mọi nhóm. */
  categoryId: string | null;
  onCategoryChange: (categoryId: string | null) => void;
}

/**
 * Hai hàng lọc của trang Gần tôi, dùng chung cho bản đồ và danh sách (P11 PLAN-Y4.md, P32 PLAN-Y8.md):
 * nhóm, rồi bộ lọc.
 */
export function NearbyFilters({
  categoryId,
  onCategoryChange,
}: NearbyFiltersProps): React.JSX.Element {
  return (
    <IonToolbar className="wtg-nearby-filters">
      <CategoryFilterBar selected={categoryId} onChange={onCategoryChange} />
      <FacetFilterBar categoryId={categoryId} />
    </IonToolbar>
  );
}
