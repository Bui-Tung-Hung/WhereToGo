import { createContext } from 'react';
import type { PriceSegment } from '../../shared/money/priceSegments';
import type { FilterSelection } from './facetFilter';

export interface FacetFilterContextValue {
  /** Điều người dùng đang chọn, dùng chung cho mọi trang. */
  selection: FilterSelection;
  /** Giờ để xét "Đang mở"; chỉ chạy khi đang lọc "Đang mở" (P25 PLAN-Y8.md). */
  now: Date;
  /** Thêm hoặc bỏ một lựa chọn. */
  toggleTag: (tagId: string) => void;
  /** Bỏ các lựa chọn trong `tagIds` (nút "Bỏ chọn" của một tầng). */
  clearTags: (tagIds: readonly string[]) => void;
  /** Đổi mức giá; `null` là mọi giá. */
  choosePrice: (segment: PriceSegment | null) => void;
  toggleOpenNow: () => void;
  /** Bỏ hết, kể cả lựa chọn đang không áp dụng ở trang này. */
  clearAll: () => void;
}

export const FacetFilterContext = createContext<FacetFilterContextValue | undefined>(undefined);
