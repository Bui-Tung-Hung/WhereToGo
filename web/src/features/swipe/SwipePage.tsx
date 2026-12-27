import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { alertCircleOutline, cloudOfflineOutline } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import { toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { OfflineBanner } from '../../shared/components/OfflineBanner';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { useOnPageOpen } from '../../shared/hooks/useOnPageOpen';
import { createRandomSeed } from '../../shared/random/shuffle';
import { AvatarButton } from '../auth/AvatarButton';
import { CategoryFilterBar } from '../categories/CategoryFilterBar';
import { isFilterActive, pageFilterKey } from '../facet-filter/facetFilter';
import { FacetFilterBar } from '../facet-filter/FacetFilterBar';
import { useFacetFilter } from '../facet-filter/useFacetFilter';
import { useFitSplit } from '../facet-filter/useFitSplit';
import { useScopedFit } from '../facet-filter/useScopedFit';
import { PlaceInfoSheet } from '../places/PlaceInfoSheet';
import { filterPlaces } from '../places/placeFilters';
import { usePlaces } from '../places/placeQueries';
import type { PlaceWithRelations } from '../places/types';
import { LocationBar } from '../place-scope/LocationBar';
import { scopeKey } from '../place-scope/placeScope';
import { useHeldScope } from '../place-scope/useHeldScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { LikedPlacesSheet } from './LikedPlacesSheet';
import { holdDeck, type DeckSource, type EmptyDeckReason } from './swipeDeck';
import { SwipeDeckView } from './SwipeDeckView';
import { useLikedPlaces } from './useLikedPlaces';
import './swipe.css';

/** Dùng khi chưa tải xong, giữ một tham chiếu để không tính lại khu vực mỗi lần vẽ. */
const NO_PLACES: readonly PlaceWithRelations[] = [];

/** Các quán đã xem ở vùng hẹp hơn; chỉ có hiệu lực với đúng khu vực vừa mở rộng tới và bộ lọc lúc đó. */
interface SeenPlaces {
  scopeKey: string;
  filterKey: string;
  ids: ReadonlySet<string>;
}

/** Bộ thẻ để hiện, giữ qua các lần vẽ theo {@link holdDeck}. */
function useHeldDeck(latest: DeckSource): DeckSource {
  const [held, setHeld] = useState(latest);
  const deck = holdDeck(held, latest);
  if (deck !== held) {
    setHeld(deck);
  }
  return deck;
}

/**
 * Trang vuốt thẻ (U14–U17, mục 6.5 PLAN-UI-1.md): lọc theo nhóm và bộ lọc chung, vuốt phải +1 / trái −1
 * điểm hứng thú, sao = Yêu thích. Không có thanh dưới; một lần xem kéo dài tới khi về trang chủ
 * (P35). Không loại quán "Đã đi" (U15). Bộ thẻ chỉ gồm quán trong khu vực đang xem; vuốt hết rồi bấm
 * "Tìm xa thêm" thì bộ thẻ mới chỉ gồm quán mới mở thêm (P24, P25 PLAN-Y2.md). Đang xem quán cả nước
 * mà app tìm lại vị trí thì giữ nguyên bộ thẻ cho tới khi có vị trí (P42). Quán chưa rõ xếp sau quán
 * khớp; "Đang mở" tính lại thì bộ thẻ đang vuốt vẫn giữ nguyên (P25, P28 PLAN-Y8.md). Các quán vừa thích
 * được giữ qua mọi lần đổi bộ lọc và khu vực, tới khi về trang chủ hoặc xem lại từ đầu (P6 PLAN-Y11.md).
 */
export function SwipePage(): React.JSX.Element {
  const isOnline = useOnlineStatus();
  const placesQuery = usePlaces();
  const places = placesQuery.data;

  const [seed, setSeed] = useState(() => createRandomSeed());
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [infoPlaceId, setInfoPlaceId] = useState<string | null>(null);
  const [seenPlaces, setSeenPlaces] = useState<SeenPlaces | null>(null);
  const [isLikedOpen, setIsLikedOpen] = useState(false);

  const placesById = useMemo(
    () => new Map((places ?? []).map((place) => [place.id, place])),
    [places],
  );
  const liked = useLikedPlaces(placesById);
  // Bấm ‹ về trang chủ thì Ionic chỉ ẩn trang này, nên lần mở sau phải tự xoá danh sách của lần trước.
  useOnPageOpen(liked.clear);

  const { clearAll } = useFacetFilter();
  const categoryPlaces = useMemo(
    () =>
      filterPlaces(
        places ?? NO_PLACES,
        { query: '', status: 'all', categoryIds: categoryId ? [categoryId] : [] },
        new Map(),
      ),
    [places, categoryId],
  );
  const fit = useFitSplit(categoryPlaces, categoryId);
  const unclearIds = useMemo(() => new Set(fit.unclear.map((place) => place.id)), [fit.unclear]);

  const { expandTo } = usePlaceScope();
  const scope = useHeldScope();
  const { matching, unclear, nextLayer } = useScopedFit(fit, scope);
  const currentScopeKey = scopeKey(scope);
  const filterKey = `${categoryId ?? 'all'}|${pageFilterKey(fit.filter)}`;

  // Đổi bộ lọc là quên hẳn các quán đã xem, nên đổi rồi đổi lại thì bộ thẻ có đủ quán.
  if (seenPlaces !== null && seenPlaces.filterKey !== filterKey) {
    setSeenPlaces(null);
  }
  const seenIds =
    seenPlaces?.scopeKey === currentScopeKey && seenPlaces.filterKey === filterKey
      ? seenPlaces.ids
      : null;

  /** Id các quán chưa xem. */
  function unseenIds(candidates: readonly PlaceWithRelations[]): string[] {
    return candidates.filter((place) => !seenIds?.has(place.id)).map((place) => place.id);
  }

  const matchingDeckIds = unseenIds(matching.inside);
  const unclearDeckIds = unseenIds(unclear.inside);
  let emptyReason: EmptyDeckReason | null = null;
  if (places?.length === 0) {
    emptyReason = 'no-places';
  } else if (matchingDeckIds.length === 0 && unclearDeckIds.length === 0) {
    emptyReason = fit.matching.length > 0 || fit.unclear.length > 0 ? 'no-area' : 'no-match';
  }
  const deck = useHeldDeck({
    key: `${seed}|${currentScopeKey}|${filterKey}`,
    matchingIds: matchingDeckIds,
    unclearIds: unclearDeckIds,
    emptyReason,
  });

  function restart(): void {
    setSeenPlaces(null);
    setSeed(createRandomSeed());
    liked.clear();
  }

  function handleExpand(layer: number): void {
    if (scope.kind === 'near') {
      setSeenPlaces({
        scopeKey: scopeKey({ ...scope, layer }),
        filterKey,
        ids: new Set([...matching.inside, ...unclear.inside].map((place) => place.id)),
      });
      expandTo(layer);
    }
  }

  const infoPlace = infoPlaceId ? (placesById.get(infoPlaceId) ?? null) : null;

  function renderDeck(): React.JSX.Element {
    if (places === undefined) {
      if (!isOnline) {
        return (
          <EmptyState
            icon={cloudOfflineOutline}
            title="Đang offline"
            message="Chưa có dữ liệu đã lưu trên máy này."
          />
        );
      }
      if (placesQuery.isPending) {
        return (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
            <IonSpinner aria-label="Đang tải" />
          </div>
        );
      }
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được dữ liệu"
          message={toUserMessage(placesQuery.error)}
          action={{ label: 'Thử lại', onClick: () => void placesQuery.refetch() }}
        />
      );
    }

    if (scope.kind === 'locating') {
      return (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <IonSpinner aria-label="Đang xác định vị trí" />
        </div>
      );
    }

    return (
      <SwipeDeckView
        // Khoá đổi thì SwipeDeckView dựng lại từ đầu; đang trống mà có quán thì cũng phải dựng lại.
        key={`${deck.key}|${deck.emptyReason === null ? 'cards' : 'empty'}`}
        source={deck}
        seed={seed}
        placesById={placesById}
        unclearIds={unclearIds}
        isOnline={isOnline}
        nextLayer={nextLayer}
        onExpand={handleExpand}
        onRestart={restart}
        onClearFilter={isFilterActive(fit.filter) ? clearAll : null}
        onOpenInfo={setInfoPlaceId}
        likedPlaces={liked.likedPlaces}
        onOpenLiked={() => setIsLikedOpen(true)}
        onSwiped={liked.recordSwipe}
        onReverted={liked.revertSwipe}
      />
    );
  }

  return (
    <IonPage className="wtg-theme-swipe">
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton className="wtg-swipe-back" defaultHref="/home" text="" />
          </IonButtons>
          <IonTitle className="wtg-swipe-title">
            <span className="wtg-swipe-title__main">
              <span className="wtg-swipe-title__dot" aria-hidden="true" />
              Chọn quán
            </span>
            <span className="wtg-swipe-title__sub">Vuốt để khám phá</span>
          </IonTitle>
          <IonButtons slot="end">
            <AvatarButton />
          </IonButtons>
        </IonToolbar>
        <LocationBar />
      </IonHeader>
      <IonContent scrollY={false}>
        <div className="wtg-swipe-layout">
          <div className="wtg-swipe-filters">
            {!isOnline && <OfflineBanner />}
            <CategoryFilterBar selected={categoryId} onChange={setCategoryId} />
            <FacetFilterBar categoryId={categoryId} />
          </div>
          {renderDeck()}
        </div>
      </IonContent>
      <LikedPlacesSheet
        isOpen={isLikedOpen}
        places={liked.likedPlaces}
        onDidDismiss={() => setIsLikedOpen(false)}
        onOpenInfo={setInfoPlaceId}
      />
      <PlaceInfoSheet place={infoPlace} onDidDismiss={() => setInfoPlaceId(null)} theme="swipe" />
    </IonPage>
  );
}
