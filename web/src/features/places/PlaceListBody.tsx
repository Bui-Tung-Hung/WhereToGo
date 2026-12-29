import { IonSpinner } from '@ionic/react';
import { locationOutline, mapOutline, searchOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../shared/components/EmptyState';
import { haversineMeters, type LatLng } from '../../shared/geo/distance';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { useAuth } from '../auth/useAuth';
import { useConnection } from '../connection/useConnection';
import { isFilterActive } from '../facet-filter/facetFilter';
import { useFacetFilter } from '../facet-filter/useFacetFilter';
import type { FitSplit } from '../facet-filter/useFitSplit';
import { useScopedFit } from '../facet-filter/useScopedFit';
import { LOCATION_PERMISSION_STEPS } from '../location/geolocation';
import { NoPersonalPlaces } from '../personal-view/NoPersonalPlaces';
import { canRemove, personalMarks } from '../personal-view/personalMarks';
import { PersonalViewHint } from '../personal-view/PersonalViewHint';
import { usePersonalView } from '../personal-view/usePersonalView';
import { EmptyArea } from '../place-scope/EmptyArea';
import { FartherPlaces } from '../place-scope/FartherPlaces';
import { locationOf, scopeOrigin } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { PlaceCard } from './PlaceCard';
import { sortPlaces } from './placeFilters';
import type { PlaceWithRelations } from './types';

export interface PlaceListBodyProps {
  /** `nearby` sắp theo khoảng cách tới tâm khu vực; `explore` sắp theo `sortMode`. */
  mode: 'explore' | 'nearby';
  sortMode: 'recent' | 'rating';
  /** Quán khớp và quán chưa rõ, chưa xét khu vực. */
  fit: FitSplit;
  /** Đang gõ ở ô tìm: bỏ qua khu vực (P23). */
  isSearching: boolean;
  /** Người dùng đang gõ tìm hoặc đang lọc thêm. */
  hasExtraFilter: boolean;
  /** Có quán nào không, chưa tính bộ lọc và lựa chọn Toàn bộ / Cá nhân. */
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
 *
 * Quán chưa ghi đủ thông tin đang lọc nằm riêng ở phần "Chưa rõ", sau mọi quán khớp (P26 PLAN-Y8.md).
 *
 * Đang xem "Cá nhân" thì mỗi quán có nhãn cho biết vì sao nó ở đây và nút "Gỡ"; chỗ trống có thêm nút "Xem
 * toàn bộ" (P14, P15, P20, P21 PLAN-Y7.md). Không ghi được lên máy chủ thì ẩn nút "Gỡ" (P19).
 */
export function PlaceListBody({
  mode,
  sortMode,
  fit,
  isSearching,
  hasExtraFilter,
  hasAnyPlace,
  purposeNameById,
  emptyTitle,
  emptyMessage,
}: PlaceListBodyProps): React.JSX.Element {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { choice, scope, locationProblem, expandTo, requestLocation } = usePlaceScope();
  const { clearAll } = useFacetFilter();
  const userId = useAuth().user?.id ?? null;
  const { isPersonal, removePlace } = usePersonalView();
  const canSave = useConnection().status === 'online';
  const { matching, unclear, nextLayer } = useScopedFit(fit);
  const origin = scopeOrigin(scope);
  const isFiltering = isFilterActive(fit.filter);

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
          marks={isPersonal ? personalMarks(place, userId) : undefined}
          onRemove={
            isPersonal && canSave && canRemove(place, userId) ? () => removePlace(place) : undefined
          }
        />
      );
    });
  }

  /** Gần trước, xa sau; không có tâm khu vực thì mới cập nhật trước. */
  function sortOutsiders(places: readonly PlaceWithRelations[]): PlaceWithRelations[] {
    return origin ? sortNearestFirst(places, origin) : sortPlaces(places, 'recent').sorted;
  }

  /** Phần "Chưa rõ"; không có quán nào thì không hiện. */
  function renderUnclear(places: readonly PlaceWithRelations[]): React.JSX.Element | null {
    return places.length === 0 ? null : (
      <>
        <h2 className="wtg-group-title wtg-place-list__heading">Chưa rõ</h2>
        <p className="wtg-caption wtg-place-list__hint">
          Các quán này chưa ghi đủ thông tin bạn đang lọc.
        </p>
        {renderCards(places)}
      </>
    );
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

  if (fit.matching.length === 0 && fit.unclear.length === 0) {
    if (isPersonal && !hasExtraFilter) {
      return <NoPersonalPlaces />;
    }
    return !hasExtraFilter && emptyTitle ? (
      <EmptyState icon={searchOutline} title={emptyTitle} message={emptyMessage ?? ''} />
    ) : (
      <>
        <EmptyState
          icon={searchOutline}
          title="Không tìm thấy địa điểm"
          message="Thử đổi từ khoá tìm kiếm hoặc bộ lọc."
          action={isFiltering ? { label: 'Bỏ lọc', onClick: clearAll } : undefined}
        />
        <PersonalViewHint />
      </>
    );
  }

  if (isSearching) {
    // Đang chờ vị trí thì chưa biết quán nào gần, cứ hiện hết theo thứ tự của trang.
    const isLocating = scope.kind === 'locating';
    const nearResults = isLocating ? fit.matching : matching.inside;
    const farResults = [...matching.outside, ...matching.withoutLocation];
    const unclearResults = isLocating
      ? sortForPage(fit.unclear)
      : [
          ...sortForPage(unclear.inside),
          ...sortOutsiders([...unclear.outside, ...unclear.withoutLocation]),
        ];
    return (
      <div className="wtg-place-list">
        {renderCards(sortForPage(nearResults))}
        {farResults.length > 0 && (
          <>
            <h2 className="wtg-group-title wtg-place-list__heading">Ở xa hơn</h2>
            {renderCards(sortOutsiders(farResults))}
          </>
        )}
        {renderUnclear(unclearResults)}
      </div>
    );
  }

  /** Phần đầu danh sách: quán khớp trong khu vực, hoặc câu báo khi không có. */
  function renderMatching(): React.JSX.Element | React.JSX.Element[] {
    if (matching.inside.length > 0) {
      return renderCards(sortForPage(matching.inside));
    }
    if (unclear.inside.length > 0) {
      return (
        <p className="wtg-heading wtg-place-list__no-match">
          Chưa có quán nào khớp hết bộ lọc ở đây.
        </p>
      );
    }
    return <EmptyArea nextLayer={nextLayer} onClearFilter={isFiltering ? clearAll : null} />;
  }

  const withoutLocationCount = matching.withoutLocation.length + unclear.withoutLocation.length;
  return (
    <div className="wtg-place-list">
      {renderMatching()}
      {renderUnclear(sortForPage(unclear.inside))}
      <FartherPlaces nextLayer={nextLayer} onExpand={expandTo} />
      {matching.inside.length === 0 && <PersonalViewHint />}
      {withoutLocationCount > 0 && (
        <p className="wtg-caption wtg-place-list__note">
          {withoutLocationCount} quán chưa có vị trí nên không hiện ở đây. Gõ tên để tìm.
        </p>
      )}
    </div>
  );
}
