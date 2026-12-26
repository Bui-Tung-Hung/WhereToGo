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
import type { PriceSegment } from '../../shared/money/priceSegments';
import { scopeOrigin } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { purposeNames } from '../tags/facets';
import { TagFilterBar } from '../tags/TagFilterBar';
import { useTags } from '../tags/tagQueries';
import { PlaceListBody } from './PlaceListBody';
import { filterPlaces, type StatusFilter } from './placeFilters';
import { usePlaces } from './placeQueries';
import { suggestPlaces } from './placeSuggestions';
import { PlaceSuggestionList } from './PlaceSuggestionList';

export interface PlaceListContentProps {
  /** `explore` sắp theo mới cập nhật/đánh giá; `nearby` sắp theo khoảng cách tới tâm khu vực. */
  mode: 'explore' | 'nearby';
  /** Chỉ hiện địa điểm thuộc nhóm này; không truyền hoặc `null` là mọi nhóm. */
  categoryId?: string | null;
  /** Chỉ hiện địa điểm có khoảng giá chạm phân khúc này (P12 PLAN-Y4.md). */
  priceSegment?: PriceSegment | null;
  /** Chỉ hiện địa điểm đã Yêu thích. */
  favoritesOnly?: boolean;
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
 * Phần nội dung của các trang danh sách quán: ô tìm, Mục đích, trạng thái, sắp xếp và danh sách (mục 6.6
 * PLAN.md). Bộ lọc của trang (`categoryId`, `priceSegment`, `favoritesOnly`) đọc thẳng từ props mỗi
 * lần vẽ. Chỉ hiện quán trong khu vực đang xem (`PlaceListBody`, PLAN-Y2.md). Trong lúc gõ, phần dưới
 * ô tìm là danh sách gợi ý (P37); rời ô tìm thì hiện lại bộ lọc và danh sách đầy đủ.
 */
export function PlaceListContent({
  mode,
  categoryId = null,
  priceSegment = null,
  favoritesOnly,
  emptyTitle,
  emptyMessage,
}: PlaceListContentProps): React.JSX.Element {
  const navigate = useNavigate();
  const placesQuery = usePlaces();
  const tagsQuery = useTags();
  const places = useMemo(() => placesQuery.data ?? [], [placesQuery.data]);

  const [query, setQuery] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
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
        places,
        {
          query,
          tagIds: selectedTagIds,
          status,
          categoryIds: categoryId ? [categoryId] : [],
          favoritesOnly,
          priceSegment,
        },
        tagNameById,
      ),
    [places, query, selectedTagIds, status, categoryId, favoritesOnly, priceSegment, tagNameById],
  );

  const { suggestions, total } = suggestPlaces(filtered, query, tagNameById, origin);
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

  const hasPageFilter = mode === 'nearby' && (categoryId !== null || priceSegment !== null);
  const hasExtraFilter =
    query !== '' || selectedTagIds.length > 0 || status !== 'all' || hasPageFilter;

  return (
    <div className="wtg-page" style={{ paddingBottom: 0 }}>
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
          <TagFilterBar selected={selectedTagIds} onChange={setSelectedTagIds} />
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
            <PlaceListBody
              mode={mode}
              sortMode={sortMode}
              filtered={filtered}
              isSearching={query.trim() !== ''}
              hasExtraFilter={hasExtraFilter}
              hasAnyPlace={places.length > 0}
              purposeNameById={purposeNameById}
              emptyTitle={emptyTitle}
              emptyMessage={emptyMessage}
            />
          </div>
        </>
      )}
    </div>
  );
}
