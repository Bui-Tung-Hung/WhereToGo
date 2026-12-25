import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonLabel,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  type RefresherCustomEvent,
  type SearchbarCustomEvent,
  type SegmentCustomEvent,
  type SelectCustomEvent,
} from '@ionic/react';
import { addOutline } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { OfflineBanner } from '../../shared/components/OfflineBanner';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { submitOnEnter } from '../../shared/keyboard/submitOnEnter';
import { LocationBar } from '../place-scope/LocationBar';
import { scopeOrigin } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { TagFilterBar } from '../tags/TagFilterBar';
import { useTags } from '../tags/tagQueries';
import { PlaceListBody } from './PlaceListBody';
import { filterPlaces, type StatusFilter } from './placeFilters';
import { usePlaces } from './placeQueries';
import { suggestPlaces } from './placeSuggestions';
import { PlaceSuggestionList } from './PlaceSuggestionList';

export interface PlaceListPageProps {
  /** `explore` sắp theo mới cập nhật/đánh giá; `nearby` sắp theo khoảng cách tới tâm khu vực. */
  mode: 'explore' | 'nearby';
  /** Tiêu đề trang (ví dụ "Tìm kiếm", "Yêu thích", tên nhóm). */
  title: string;
  /** Chỉ hiện địa điểm thuộc nhóm này (lối vào tạm từ thẻ nhóm trên trang chủ — P9). */
  presetCategoryId?: string;
  /** Chỉ hiện địa điểm đã Yêu thích (lối vào tạm từ nút tim — P9). */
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
 * Danh sách địa điểm (mục 6.6 PLAN.md). Từ giao diện mới phần 1 đây là trang được mở từ trang
 * chủ (có nút quay lại), dùng tạm cho Tìm kiếm, Yêu thích, thẻ nhóm (`mode="explore"`, sắp theo
 * mới cập nhật/đánh giá) và Gần tôi (`mode="nearby"`, sắp theo khoảng cách) — mục 5 PLAN-UI-1.md.
 * Bộ lọc đặt sẵn (`presetCategoryId`, `favoritesOnly`) đọc thẳng từ props mỗi lần render. Mọi chế
 * độ chỉ hiện quán trong khu vực đang xem (`PlaceListBody`, PLAN-Y2.md). Trong lúc gõ, phần dưới ô
 * tìm là danh sách gợi ý (P37); rời ô tìm thì hiện lại bộ lọc và danh sách đầy đủ.
 */
export function PlaceListPage({
  mode,
  title,
  presetCategoryId,
  favoritesOnly,
  emptyTitle,
  emptyMessage,
}: PlaceListPageProps): React.JSX.Element {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const placesQuery = usePlaces();
  const tagsQuery = useTags();
  const places = useMemo(() => placesQuery.data ?? [], [placesQuery.data]);

  const [query, setQuery] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [sortMode, setSortMode] = useState<'recent' | 'rating'>('recent');

  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const { scope, refreshPosition } = usePlaceScope();
  const origin = scopeOrigin(scope);

  const tagNameById = useMemo(
    () => new Map((tagsQuery.data ?? []).map((tag) => [tag.id, tag.name])),
    [tagsQuery.data],
  );

  const filtered = useMemo(
    () =>
      filterPlaces(
        places,
        {
          query,
          tagIds: selectedTagIds,
          status,
          categoryIds: presetCategoryId ? [presetCategoryId] : [],
          favoritesOnly,
        },
        tagNameById,
      ),
    [places, query, selectedTagIds, status, presetCategoryId, favoritesOnly, tagNameById],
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

  async function handleRefresh(event: RefresherCustomEvent): Promise<void> {
    refreshPosition();
    await Promise.all([placesQuery.refetch(), tagsQuery.refetch()]);
    event.detail.complete();
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" text="" />
          </IonButtons>
          <IonTitle>{title}</IonTitle>
        </IonToolbar>
        <LocationBar />
      </IonHeader>
      <IonContent>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">{title}</IonTitle>
          </IonToolbar>
        </IonHeader>

        <IonRefresher
          slot="fixed"
          onIonRefresh={(event: RefresherCustomEvent) => void handleRefresh(event)}
        >
          <IonRefresherContent />
        </IonRefresher>

        {!isOnline && <OfflineBanner />}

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
                  hasExtraFilter={query !== '' || selectedTagIds.length > 0 || status !== 'all'}
                  hasAnyPlace={places.length > 0}
                  tagNameById={tagNameById}
                  emptyTitle={emptyTitle}
                  emptyMessage={emptyMessage}
                />
              </div>
            </>
          )}
        </div>

        {isOnline && (
          <IonFab vertical="bottom" horizontal="end" slot="fixed">
            <IonFabButton aria-label="Thêm địa điểm" onClick={() => navigate('/places/new')}>
              <IonIcon icon={addOutline} />
            </IonFabButton>
          </IonFab>
        )}
      </IonContent>
    </IonPage>
  );
}
