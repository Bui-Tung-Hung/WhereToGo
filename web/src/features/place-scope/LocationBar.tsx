import { IonIcon, IonToolbar } from '@ionic/react';
import { chevronDownOutline, locationOutline } from 'ionicons/icons';
import type { ReactNode } from 'react';
import { scopeLabel } from './placeScope';
import './placeScope.css';
import { usePlaceScope } from './usePlaceScope';

export interface LocationBarProps {
  /** Phần đứng ở mép phải, cùng hàng với tên khu vực. */
  end?: ReactNode;
}

/**
 * Thanh khu vực, ví dụ "Gần tôi · 3 km ▾" (P3 PLAN-Y2.md), đặt trong `IonHeader` dưới thanh tiêu đề
 * của mọi trang có quán. Bấm vào mở bảng "Chọn nơi xem". Chưa có vị trí thì có thêm một dòng nhắc
 * (P12, P14).
 */
export function LocationBar({ end }: LocationBarProps): React.JSX.Element {
  const { choice, scope, locationProblem, openPicker, requestLocation } = usePlaceScope();
  const label = scopeLabel(choice, scope);
  const needsLocation = choice.center.kind === 'me' && locationProblem !== null;

  return (
    <IonToolbar className="wtg-location-toolbar">
      <div className="wtg-location-bar">
        <div className="wtg-location-bar__row">
          <button
            type="button"
            className="wtg-location-bar__button"
            aria-label={`Nơi đang xem: ${label}. Bấm để đổi.`}
            onClick={openPicker}
          >
            <IonIcon icon={locationOutline} aria-hidden="true" />
            <span className="wtg-location-bar__label">{label}</span>
            <IonIcon icon={chevronDownOutline} aria-hidden="true" />
          </button>
          {end}
        </div>
        {needsLocation && (
          <button
            type="button"
            className="wtg-location-bar__hint"
            onClick={() => void requestLocation()}
          >
            {locationProblem === 'failed'
              ? 'Chưa lấy được vị trí. Thử lại'
              : 'Bật vị trí để thấy quán gần bạn'}
          </button>
        )}
      </div>
    </IonToolbar>
  );
}
