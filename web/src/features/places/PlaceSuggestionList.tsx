import { IonItem, IonLabel, IonList, IonNote } from '@ionic/react';
import { formatDistance, haversineMeters, type LatLng } from '../../shared/geo/distance';
import { locationOf } from '../place-scope/placeScope';
import type { PlaceWithRelations } from './types';

export interface PlaceSuggestionListProps {
  suggestions: readonly PlaceWithRelations[];
  /** Tổng số quán khớp, cho dòng "Xem tất cả". */
  total: number;
  /** Tâm khu vực, để ghi khoảng cách. */
  origin: LatLng | null;
  onOpen: (placeId: string) => void;
  onShowAll: () => void;
}

/** Danh sách gợi ý dưới ô tìm (P37 PLAN-Y2.md). */
export function PlaceSuggestionList({
  suggestions,
  total,
  origin,
  onOpen,
  onShowAll,
}: PlaceSuggestionListProps): React.JSX.Element {
  return (
    // Chặn `mousedown` để ô tìm không mất chọn, nếu không danh sách biến mất trước khi nhận cú chạm.
    <IonList onMouseDown={(event) => event.preventDefault()}>
      {suggestions.map((place) => {
        const location = locationOf(place);
        return (
          <IonItem
            key={place.id}
            button
            detail={false}
            className="wtg-tap-target"
            onClick={() => onOpen(place.id)}
          >
            <IonLabel>
              {place.name}
              {place.address && <p style={{ color: 'var(--ion-color-medium)' }}>{place.address}</p>}
            </IonLabel>
            {origin && location && (
              <IonNote slot="end" color="medium">
                {formatDistance(haversineMeters(origin, location))}
              </IonNote>
            )}
          </IonItem>
        );
      })}
      <IonItem button detail={false} lines="none" className="wtg-tap-target" onClick={onShowAll}>
        <IonLabel color="primary">Xem tất cả {total} kết quả</IonLabel>
      </IonItem>
    </IonList>
  );
}
