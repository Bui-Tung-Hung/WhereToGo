import { IonSpinner } from '@ionic/react';
import { locationOutline, mapOutline, searchOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../shared/components/EmptyState';
import { haversineMeters, type LatLng } from '../../shared/geo/distance';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { LOCATION_PERMISSION_STEPS } from '../location/geolocation';
import { FartherPlaces } from '../place-scope/FartherPlaces';
import { emptyScopeTitle, locationOf, scopeOrigin } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { useScopedPlaces } from '../place-scope/useScopedPlaces';
import { PlaceCard } from './PlaceCard';
import { sortPlaces } from './placeFilters';
import type { PlaceWithRelations } from './types';

export interface PlaceListBodyProps {
  /** `nearby` sắp theo khoảng cách tới tâm khu vực; `explore` sắp theo `sortMode`. */
  mode: 'explore' | 'nearby';
  sortMode: 'recent' | 'rating';
  /** Các quán khớp bộ lọc của trang, chưa xét khu vực; giữ nguyên tham chiếu giữa các lần vẽ. */
  filtered: readonly PlaceWithRelations[];
  /** Đang gõ ở ô tìm: bỏ qua khu vực (P23). */
  isSearching: boolean;
  /** Người dùng đang gõ tìm hoặc đang lọc thêm theo Mục đích, trạng thái. */
  hasExtraFilter: boolean;
  /** Có quán nào không, chưa tính bộ lọc. */
  hasAnyPlace: boolean;
  /** Tên các Mục đích theo id, cho thẻ quán. */
  purposeNameById: ReadonlyMap<string, string>;
  /** Tiêu đề trạng thái rỗng khi chưa lọc gì thêm mà danh sách vẫn trống. */
  emptyTitle?: string;
  /** Câu mô tả đi kèm `emptyTitle`. */
  emptyMessage?: string;
}

/** Gần `origin` trước; quán chưa có vị trí xếp sau cùng, mới cập nhật trước. */
function sortNearestFirst(
  places: readonly PlaceWithRelations[],
  origin: LatLng,
): PlaceWithRelations[] {
  const withoutLocation = places.filter((place) => locationOf(place) === null);
  return [
    ...sortPlaces(places, 'distance', origin).sorted,
    ...sortPlaces(withoutLocation, 'recent').sorted,
  ];
}

/**
 * Phần danh sách của `PlaceListContent`, theo khu vực đang xem (P5, P9, P21–P23 PLAN-Y2.md):
 * - bình thường: chỉ quán trong khu vực, cuối danh sách có "Tìm xa thêm" và số quán bị ẩn vì chưa
 *   có vị trí;
 * - đang gõ tìm: quán trong khu vực trước, rồi tới tiêu đề "Ở xa hơn" và các quán còn lại.
 */
export function PlaceListBody({
  mode,
  sortMode,
  filtered,
  isSearching,
  hasExtraFilter,
  hasAnyPlace,
  purposeNameById,
  emptyTitle,
  emptyMessage,
}: PlaceListBodyProps): React.JSX.Element {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { choice, scope, locationProblem, expandTo, openPicker, requestLocation } = usePlaceScope();
  const { inside, outside, withoutLocation, nextLayer } = useScopedPlaces(filtered);
  const origin = scopeOrigin(scope);

  function sortForPage(places: readonly PlaceWithRelations[]): PlaceWithRelations[] {
    if (mode === 'nearby') {
      return origin ? sortNearestFirst(places, origin) : sortPlaces(places, 'recent').sorted;
    }
    return sortPlaces(places, sortMode).sorted;
  }

  function renderCards(places: readonly PlaceWithRelations[]): React.JSX.Element[] {
    return places.map((place) => {
      const location = locationOf(place);
      return (
        <PlaceCard
          key={place.id}
          place={place}
          purposeNameById={purposeNameById}
          distanceMeters={origin && location ? haversineMeters(origin, location) : undefined}
        />
      );
    });
  }

  if (!hasAnyPlace) {
    return (
      <EmptyState
        icon={mapOutline}
        title="Chưa có địa điểm nào"
        message="Bắt đầu lưu lại những nơi bạn muốn nhớ."
        action={
          isOnline
            ? { label: 'Thêm địa điểm đầu tiên', onClick: () => navigate('/places/new') }
            : undefined
        }
      />
    );
  }

  if (!isSearching && scope.kind === 'locating') {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <IonSpinner aria-label="Đang xác định vị trí" />
      </div>
    );
  }

  if (
    !isSearching &&
    mode === 'nearby' &&
    choice.center.kind === 'me' &&
    locationProblem !== null
  ) {
    const retry = { label: 'Thử lại', onClick: () => void requestLocation() };
    return locationProblem === 'failed' ? (
      <EmptyState
        icon={locationOutline}
        title="Không lấy được vị trí"
        message="Không xác định được vị trí hiện tại. Hãy thử lại ở nơi thoáng hơn."
        action={retry}
      />
    ) : (
      <EmptyState
        icon={locationOutline}
        title="Chưa có quyền vị trí"
        message={
          locationProblem === 'denied'
            ? LOCATION_PERMISSION_STEPS
            : 'Bật vị trí để thấy quán gần bạn.'
        }
        action={locationProblem === 'denied' ? retry : { ...retry, label: 'Bật vị trí' }}
      />
    );
  }

  if (filtered.length === 0) {
    return !hasExtraFilter && emptyTitle ? (
      <EmptyState icon={searchOutline} title={emptyTitle} message={emptyMessage ?? ''} />
    ) : (
      <EmptyState
        icon={searchOutline}
        title="Không tìm thấy địa điểm"
        message="Thử đổi từ khoá tìm kiếm hoặc bộ lọc."
      />
    );
  }

  if (isSearching) {
    // Đang chờ vị trí thì chưa biết quán nào gần, cứ hiện hết theo thứ tự của trang.
    const nearResults = scope.kind === 'locating' ? filtered : inside;
    const farResults = [...outside, ...withoutLocation];
    return (
      <div className="wtg-place-list">
        {renderCards(sortForPage(nearResults))}
        {farResults.length > 0 && (
          <>
            <h2 className="wtg-group-title wtg-place-list__heading">Ở xa hơn</h2>
            {renderCards(
              origin
                ? sortNearestFirst(farResults, origin)
                : sortPlaces(farResults, 'recent').sorted,
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="wtg-place-list">
      {inside.length === 0 ? (
        <EmptyState
          icon={locationOutline}
          title={emptyScopeTitle(scope)}
          message={nextLayer ? 'Thử tìm xa hơn, hoặc đổi nơi xem.' : 'Thử đổi nơi xem.'}
          action={nextLayer ? undefined : { label: 'Đổi nơi xem', onClick: openPicker }}
        />
      ) : (
        renderCards(sortForPage(inside))
      )}
      <FartherPlaces nextLayer={nextLayer} onExpand={expandTo} />
      {withoutLocation.length > 0 && (
        <p className="wtg-caption wtg-place-list__note">
          {withoutLocation.length} quán chưa có vị trí nên không hiện ở đây. Gõ tên để tìm.
        </p>
      )}
    </div>
  );
}
