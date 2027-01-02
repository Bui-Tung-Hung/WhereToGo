import {
  IonLabel,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  type SearchbarCustomEvent,
  type SegmentCustomEvent,
  type SelectCustomEvent,
} from '@ionic/react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { submitOnEnter } from '../../shared/keyboard/submitOnEnter';
import { isFilterActive } from '../facet-filter/facetFilter';
import { FacetFilterBar } from '../facet-filter/FacetFilterBar';
import { useFitSplit } from '../facet-filter/useFitSplit';
import { useViewedPlaces } from '../personal-view/useViewedPlaces';
import { scopeOrigin } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { purposeNames } from '../tags/facets';
import { useTags } from '../tags/tagQueries';
import { PlaceListBody } from './PlaceListBody';
import { filterPlaces, type StatusFilter } from './placeFilters';
import { usePlaces } from './placeQueries';
import { PlacesLoadState } from './PlacesLoadState';
import { suggestPlaces } from './placeSuggestions';
import { PlaceSuggestionList } from './PlaceSuggestionList';

export interface PlaceListContentProps {
  /** `explore` sắp theo mới cập nhật/đánh giá; `nearby` sắp theo khoảng cách tới tâm khu vực. */
  mode: 'explore' | 'nearby';
  /** Chỉ hiện địa điểm thuộc nhóm này; không truyền hoặc `null` là mọi nhóm. */
  categoryId?: string | null;
  /** Tiêu đề trạng thái rỗng khi chưa lọc gì thêm mà danh sách vẫn trống. */
  emptyTitle?: string;
  /** Câu mô tả đi kèm `emptyTitle`. */
  emptyMessage?: string;
}

const STATUS_SEGMENTS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'interested', label: 'Hứng thú' },
  { value: 'not_visited', label: 'Chưa đi' },
  { value: 'visited', label: 'Đã đi' },
];

const SEARCH_DEBOUNCE_MS = 200;

/**
 * Phần nội dung của các trang danh sách quán: ô tìm, hàng nút lọc, trạng thái, sắp xếp và danh sách (mục
 * 6.6 PLAN.md). Trang Gần tôi có hàng nút lọc ở đầu trang nên ở đây không vẽ lại. Nhóm của trang
 * (`categoryId`) đọc thẳng từ props mỗi lần vẽ. Chỉ hiện quán theo lựa chọn Toàn bộ / Cá nhân (P8
 * PLAN-Y7.md) và trong khu vực đang xem (`PlaceListBody`, PLAN-Y2.md). Trong lúc gõ, phần dưới ô tìm là
 * danh sách gợi ý (P37); rời ô tìm thì hiện lại bộ lọc và danh sách đầy đủ. Máy này chưa có danh sách quán
 * nào thì chỗ của danh sách ghi lý do (`PlacesLoadState`, P33 PLAN-Y11.md). Cuối trang chừa chỗ cho nút ＋
 * nổi của trang chứa nó (P27 PLAN-Y7.md).
 */
export function PlaceListContent({
  mode,
  categoryId = null,
  emptyTitle,
  emptyMessage,
}: PlaceListContentProps): React.JSX.Element {
  const navigate = useNavigate();
  const placesQuery = usePlaces();
  const tagsQuery = useTags();
  const places = useMemo(() => placesQuery.data ?? [], [placesQuery.data]);
  const viewedPlaces = useViewedPlaces(places);

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sortMode, setSortMode] = useState<'recent' | 'rating'>('recent');

  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const { scope } = usePlaceScope();
  const origin = scopeOrigin(scope);

  const tagNameById = useMemo(
    () => new Map((tagsQuery.data ?? []).map((tag) => [tag.id, tag.name])),
    [tagsQuery.data],
  );
  const purposeNameById = useMemo(() => purposeNames(tagsQuery.data ?? []), [tagsQuery.data]);

  const filtered = useMemo(
    () =>
      filterPlaces(
        viewedPlaces,
        { query, status, categoryIds: categoryId ? [categoryId] : [] },
        tagNameById,
      ),
    [viewedPlaces, query, status, categoryId, tagNameById],
  );
  const fit = useFitSplit(filtered, categoryId);

  const { suggestions, total } = suggestPlaces(
    [...fit.matching, ...fit.unclear],
    query,
    tagNameById,
    origin,
    new Set(fit.unclear.map((place) => place.id)),
  );
  const isSuggesting = isSearchFocused && suggestions.length > 0;

  /** Rời ô tìm: cất bàn phím và hiện danh sách đầy đủ. */
  function leaveSearch(): void {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setIsSearchFocused(false);
  }

  function openSuggestion(placeId: string): void {
    navigate(`/places/${placeId}`);
    leaveSearch();
  }

  const hasPageFilter = mode === 'nearby' && categoryId !== null;
  const hasExtraFilter =
    query !== '' || isFilterActive(fit.filter) || status !== 'all' || hasPageFilter;

  return (
    <div className="wtg-page wtg-page--above-fab">
      <div
        onFocus={() => setIsSearchFocused(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsSearchFocused(false);
          }
        }}
      >
        <IonSearchbar
          placeholder="Tìm tên, địa chỉ, ghi chú…"
          debounce={SEARCH_DEBOUNCE_MS}
          enterkeyhint="search"
          value={query}
          onIonInput={(event: SearchbarCustomEvent) => setQuery(event.detail.value ?? '')}
          onKeyDown={submitOnEnter(leaveSearch)}
        />
        {isSuggesting && (
          <PlaceSuggestionList
            suggestions={suggestions}
            total={total}
            origin={origin}
            onOpen={openSuggestion}
            onShowAll={leaveSearch}
          />
        )}
      </div>

      {!isSuggesting && (
        <>
          {mode === 'explore' && <FacetFilterBar categoryId={categoryId} />}
          <IonSegment
            value={status}
            onIonChange={(event: SegmentCustomEvent) =>
              setStatus(event.detail.value as StatusFilter)
            }
          >
            {STATUS_SEGMENTS.map((segment) => (
              <IonSegmentButton key={segment.value} value={segment.value}>
                <IonLabel>{segment.label}</IonLabel>
              </IonSegmentButton>
            ))}
          </IonSegment>

          {mode === 'explore' && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '8px 0' }}>
              <IonSelect
                interface="action-sheet"
                aria-label="Sắp xếp"
                value={sortMode}
                onIonChange={(event: SelectCustomEvent) =>
                  setSortMode(event.detail.value as 'recent' | 'rating')
                }
              >
                <IonSelectOption value="recent">Mới cập nhật</IonSelectOption>
                <IonSelectOption value="rating">Đánh giá cao</IonSelectOption>
              </IonSelect>
            </div>
          )}

          <div style={{ marginTop: 16 }}>
            {placesQuery.data === undefined ? (
              <PlacesLoadState />
            ) : (
              <PlaceListBody
                mode={mode}
                sortMode={sortMode}
                fit={fit}
                isSearching={query.trim() !== ''}
                hasExtraFilter={hasExtraFilter}
                hasAnyPlace={places.length > 0}
                purposeNameById={purposeNameById}
                emptyTitle={emptyTitle}
                emptyMessage={emptyMessage}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
