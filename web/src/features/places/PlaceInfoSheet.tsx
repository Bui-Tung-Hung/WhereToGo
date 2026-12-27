import { IonContent, IonIcon, IonModal } from '@ionic/react';
import { closeOutline, navigateOutline, shareOutline, starOutline } from 'ionicons/icons';
import { useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistance } from '../../shared/geo/distance';
import { useCategories } from '../categories/categoryQueries';
import { resolvePlaceCategories } from '../categories/categoryRules';
import { groupDistances } from '../group/groupPeople';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { canSharePlace } from '../share/placeShareText';
import { useSharePlaces } from '../share/useSharePlaces';
import { purposeNames } from '../tags/facets';
import { useTags } from '../tags/tagQueries';
import { buildGoogleMapsLink } from './buildGoogleMapsLink';
import { openMapsLink } from './openMapsLink';
import { PlaceInfoHeader } from './PlaceInfoHeader';
import { PlaceStoryBlock } from './PlaceStoryBlock';
import type { PlaceWithRelations } from './types';
import { usePlaceDistance } from './usePlaceDistance';
import './placeInfoSheet.css';

export interface PlaceInfoSheetProps {
  /** Địa điểm đang xem; `null` = bảng đóng. Nơi gọi chỉ đặt về `null` trong `onDidDismiss`. */
  place: PlaceWithRelations | null;
  /** Gọi khi bảng đã đóng hẳn (vuốt xuống, bấm nền, bấm "Đóng" hoặc "Xem đầy đủ"). */
  onDidDismiss: () => void;
  /** Hệ màu của trang đang mở bảng (lớp `.wtg-theme-*` gắn lên modal). */
  theme: 'home' | 'swipe';
}

/** Dòng "Người 2: 4,0 km · Người 3: 5,2 km" (P29 PLAN-Y4.md), rỗng khi không có nhóm. */
function useGroupText(place: PlaceWithRelations | null): string {
  const { center } = usePlaceScope().choice;
  if (place === null || center.kind !== 'group') {
    return '';
  }
  return groupDistances(center.people, place)
    .map(({ name, meters }) => `${name}: ${formatDistance(meters)}`)
    .join(' · ');
}

/**
 * Bảng trượt lên dùng chung cho trang chủ và trang vuốt thẻ (M5, mục 6.4 PLAN-UI-1.md): thông
 * tin nhanh của một địa điểm, nút "Chỉ đường" (mở Google Maps tại quán — U13), "Xem đầy đủ" (trang chi
 * tiết) và "Gửi" cho bạn bè (P13 PLAN-Y11.md, chỉ quán đã duyệt). Mốc cuối của sheet là 1 (P17); nội dung cuộn được trong `IonContent`.
 */
export function PlaceInfoSheet({
  place,
  onDidDismiss,
  theme,
}: PlaceInfoSheetProps): React.JSX.Element {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const navigate = useNavigate();
  const sharePlaces = useSharePlaces();
  const { data: categories = [] } = useCategories();
  const { data: tags = [] } = useTags();
  const isOpen = place !== null;
  const distanceText = usePlaceDistance(place);
  const groupText = useGroupText(place);

  const placeCategories = useMemo(
    () => (place ? resolvePlaceCategories(place, categories) : []),
    [place, categories],
  );
  const purposes = useMemo(
    () => [...purposeNames(tags.filter((tag) => place?.tagIds.includes(tag.id))).values()],
    [place, tags],
  );

  async function handleViewFull(placeId: string): Promise<void> {
    await modalRef.current?.dismiss();
    navigate(`/places/${placeId}`);
  }

  const mapsLink = place ? buildGoogleMapsLink(place) : null;

  return (
    <IonModal
      ref={modalRef}
      className={`wtg-theme-${theme} wtg-info-sheet`}
      isOpen={isOpen}
      onDidDismiss={onDidDismiss}
      breakpoints={[0, 0.6, 1]}
      initialBreakpoint={0.6}
      handle
    >
      {place && (
        <IonContent>
          <div className="wtg-info-sheet__body">
            <div className="wtg-info-sheet__top">
              <p className="wtg-info-sheet__label">
                <IonIcon icon={starOutline} aria-hidden="true" />
                Thông tin nhanh
              </p>
              <button
                type="button"
                className="wtg-info-close"
                aria-label="Đóng"
                onClick={() => void modalRef.current?.dismiss()}
              >
                <span>
                  <IonIcon icon={closeOutline} aria-hidden="true" />
                </span>
              </button>
            </div>

            <PlaceInfoHeader
              place={place}
              categories={placeCategories}
              purposes={purposes}
              distanceText={distanceText}
              groupText={groupText}
            />

            <div className="wtg-info-actions">
              {mapsLink && (
                <button
                  type="button"
                  className="wtg-info-button wtg-info-button--primary"
                  onClick={() => openMapsLink(mapsLink)}
                >
                  <IonIcon icon={navigateOutline} aria-hidden="true" />
                  Chỉ đường
                </button>
              )}
              <button
                type="button"
                className="wtg-info-button"
                onClick={() => void handleViewFull(place.id)}
              >
                Xem đầy đủ
              </button>
              {canSharePlace(place) && (
                <button
                  type="button"
                  className="wtg-info-button wtg-info-button--fit"
                  onClick={() => void sharePlaces([place])}
                >
                  <IonIcon icon={shareOutline} aria-hidden="true" />
                  Gửi
                </button>
              )}
            </div>

            <PlaceStoryBlock story={place.story} />
          </div>
        </IonContent>
      )}
    </IonModal>
  );
}
