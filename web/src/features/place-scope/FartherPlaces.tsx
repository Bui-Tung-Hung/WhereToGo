import { IonButton } from '@ionic/react';
import { formatDistance } from '../../shared/geo/distance';
import type { NextLayer } from './placeScope';
import './placeScope.css';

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
  return (
    <div className="wtg-farther">
      <p>
        {nextLayer.isMatch ? 'Quán khớp gần nhất' : 'Quán gần nhất'} ngoài vùng này cách{' '}
        {formatDistance(nextLayer.nearestMeters)}
      </p>
      <IonButton
        className="wtg-tap-target"
        fill="outline"
        onClick={() => onExpand(nextLayer.layer)}
      >
        Tìm xa thêm
      </IonButton>
    </div>
  );
}
