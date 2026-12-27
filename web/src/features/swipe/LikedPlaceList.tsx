import { IonButton, IonIcon } from '@ionic/react';
import { navigateOutline, shareOutline } from 'ionicons/icons';
import { formatVndRange } from '../../shared/money/vnd';
import { buildGoogleMapsLink } from '../places/buildGoogleMapsLink';
import { openMapsLink } from '../places/openMapsLink';
import type { PlaceWithRelations } from '../places/types';
import { usePlaceDistance } from '../places/usePlaceDistance';
import { canSharePlace, MAX_SHARED_PLACES, sharedPlaces } from '../share/placeShareText';
import { useSharePlaces } from '../share/useSharePlaces';

export interface LikedPlaceListProps {
  /** Các quán vừa thích, thích trước đứng trước. */
  places: readonly PlaceWithRelations[];
  /** Bấm vào tên một quán. */
  onOpenInfo: (placeId: string) => void;
}

/**
 * Danh sách quán vừa thích và nút "Gửi danh sách" (P10, P17, P18 PLAN-Y11.md), dùng ở bảng trượt lên và
 * lúc hết thẻ. Số đứng trước tên là số của quán trong tin nhắn; quán không vào tin thì không có số.
 */
export function LikedPlaceList({ places, onOpenInfo }: LikedPlaceListProps): React.JSX.Element {
  const sharePlaces = useSharePlaces();
  const shared = sharedPlaces(places);
  const sendableCount = places.filter(canSharePlace).length;

  return (
    <>
      <ul className="wtg-liked-list">
        {places.map((place) => {
          const position = shared.indexOf(place) + 1;
          return (
            <LikedPlaceRow
              key={place.id}
              place={place}
              position={position > 0 ? position : null}
              onOpen={() => onOpenInfo(place.id)}
            />
          );
        })}
      </ul>
      {sendableCount < places.length && (
        <p className="wtg-liked-note">Quán chưa duyệt không có trong tin nhắn.</p>
      )}
      {sendableCount > MAX_SHARED_PLACES && (
        <p className="wtg-liked-note">Tin nhắn chỉ gồm {MAX_SHARED_PLACES} quán đầu.</p>
      )}
      {shared.length > 0 && (
        <IonButton
          className="wtg-tap-target"
          expand="block"
          onClick={() => void sharePlaces(shared)}
        >
          <IonIcon icon={shareOutline} slot="start" aria-hidden="true" />
          Gửi danh sách
        </IonButton>
      )}
    </>
  );
}

interface LikedPlaceRowProps {
  place: PlaceWithRelations;
  /** Số của quán trong tin nhắn; `null` khi quán không vào tin. */
  position: number | null;
  onOpen: () => void;
}

/** Một quán: số, tên, giá và khoảng cách (thiếu thì bỏ), nút "Chỉ đường". */
function LikedPlaceRow({ place, position, onOpen }: LikedPlaceRowProps): React.JSX.Element {
  const distanceText = usePlaceDistance(place);
  const details = [formatVndRange(place.priceMinVnd, place.priceMaxVnd), distanceText]
    .filter(Boolean)
    .join(' · ');
  const mapsLink = buildGoogleMapsLink(place);

  return (
    <li className="wtg-liked-row">
      <span className="wtg-liked-row__position">{position}</span>
      <button type="button" className="wtg-liked-row__main" onClick={onOpen}>
        <span className="wtg-liked-row__name">{place.name}</span>
        {details && <span className="wtg-liked-row__details">{details}</span>}
      </button>
      {mapsLink && (
        <button
          type="button"
          className="wtg-liked-row__directions"
          aria-label={`Chỉ đường tới ${place.name}`}
          onClick={() => openMapsLink(mapsLink)}
        >
          <IonIcon icon={navigateOutline} aria-hidden="true" />
          Chỉ đường
        </button>
      )}
    </li>
  );
}
