import { ActionHint } from '../../shared/components/ActionHint';
import { formatDistance } from '../../shared/geo/distance';
import type { NextLayer } from './placeScope';

export interface FartherPlacesProps {
  /** Lớp gần nhất có thêm quán khớp bộ lọc của trang; `null` thì không hiện gì. */
  nextLayer: NextLayer | null;
  onExpand: (layer: number) => void;
}

/**
 * Câu "Quán gần nhất ngoài vùng này cách 14 km" và nút "Tìm xa thêm" (P5 PLAN-Y2.md). Đang lọc thì câu
 * ghi rõ là quán khớp (P27 PLAN-Y8.md).
 */
export function FartherPlaces({
  nextLayer,
  onExpand,
}: FartherPlacesProps): React.JSX.Element | null {
  if (nextLayer === null) {
    return null;
  }
  const subject = nextLayer.isMatch ? 'Quán khớp gần nhất' : 'Quán gần nhất';
  return (
    <ActionHint
      text={`${subject} ngoài vùng này cách ${formatDistance(nextLayer.nearestMeters)}`}
      label="Tìm xa thêm"
      onClick={() => onExpand(nextLayer.layer)}
    />
  );
}
