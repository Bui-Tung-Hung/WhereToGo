import { IonButton } from '@ionic/react';
import { FartherPlaces } from '../place-scope/FartherPlaces';
import type { NextLayer } from '../place-scope/placeScope';
import { cascadeDelay } from './HomeCardLayout';

export interface EmptyAreaCardProps {
  /** Ví dụ "Chưa có quán nào quanh đây". */
  title: string;
  /** Lớp gần nhất có thêm quán; `null` thì thay bằng nút "Đổi nơi xem". */
  nextLayer: NextLayer | null;
  onExpand: (layer: number) => void;
  onChangeArea: () => void;
}

/** Thẻ đứng vào chỗ của "Hôm nay thử quán này" khi khu vực không có quán nào (P19 PLAN-Y2.md). */
export function EmptyAreaCard({
  title,
  nextLayer,
  onExpand,
  onChangeArea,
}: EmptyAreaCardProps): React.JSX.Element {
  return (
    <div
      className="wtg-home-card wtg-empty-area-card wtg-cascade"
      style={{ animationDelay: cascadeDelay(0) }}
    >
      <p className="wtg-empty-area-card__title">{title}</p>
      {nextLayer ? (
        <FartherPlaces nextLayer={nextLayer} onExpand={onExpand} />
      ) : (
        <IonButton className="wtg-tap-target" fill="outline" onClick={onChangeArea}>
          Đổi nơi xem
        </IonButton>
      )}
    </div>
  );
}
