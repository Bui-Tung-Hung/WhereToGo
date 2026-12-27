import { IonItem, IonLabel, IonList } from '@ionic/react';
import { useMemo, useState } from 'react';
import { PlaceInfoSheet } from '../places/PlaceInfoSheet';
import { usePlaces } from '../places/placeQueries';
import { findSimilarPlaces, type PlaceCandidate } from './similarPlaces';

export interface SimilarPlacesHintProps {
  /** Quán đang thêm hoặc đang duyệt. */
  candidate: PlaceCandidate;
}

/**
 * Lời nhắc "Có vẻ đã có quán này" (P24, P25 PLAN-Y11.md): tối đa 3 quán giống `candidate` trong danh sách
 * của người đang xem. Bấm một quán thì mở bảng thông tin nhanh ngay tại trang. Không có quán giống thì không
 * vẽ gì. Chỉ là lời nhắc, không chặn việc lưu hay duyệt.
 */
export function SimilarPlacesHint({ candidate }: SimilarPlacesHintProps): React.JSX.Element | null {
  const { data: places } = usePlaces();
  const [openPlaceId, setOpenPlaceId] = useState<string | null>(null);
  const similarPlaces = useMemo(
    () => findSimilarPlaces(candidate, places ?? []),
    [candidate, places],
  );
  const openPlace = places?.find((place) => place.id === openPlaceId) ?? null;

  if (similarPlaces.length === 0 && openPlace === null) {
    return null;
  }
  return (
    <div className="wtg-group">
      <div role="status">
        <p className="wtg-group-title">Có vẻ đã có quán này</p>
        <IonList>
          {similarPlaces.map((place) => (
            <IonItem
              key={place.id}
              button
              className="wtg-tap-target"
              onClick={() => setOpenPlaceId(place.id)}
            >
              <IonLabel>
                {place.name}
                {place.address && <p className="wtg-row-detail">{place.address}</p>}
              </IonLabel>
            </IonItem>
          ))}
        </IonList>
      </div>
      <PlaceInfoSheet place={openPlace} onDidDismiss={() => setOpenPlaceId(null)} theme="home" />
    </div>
  );
}
