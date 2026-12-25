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
import { createRandomSeed } from '../../shared/random/shuffle';
import { AvatarButton } from '../auth/AvatarButton';
import { CategoryFilterBar } from '../categories/CategoryFilterBar';
import { PlaceInfoSheet } from '../places/PlaceInfoSheet';
import { filterPlaces } from '../places/placeFilters';
import { usePlaces } from '../places/placeQueries';
import type { PlaceWithRelations } from '../places/types';
import { LocationBar } from '../place-scope/LocationBar';
import { holdScope, scopeKey } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { useScopedPlaces } from '../place-scope/useScopedPlaces';
import { TagFilterBar } from '../tags/TagFilterBar';
import { SwipeDeckView } from './SwipeDeckView';
import type { EmptyDeckReason } from './SwipeEmptyState';
import './swipe.css';

/** Dùng khi chưa tải xong, giữ một tham chiếu để không tính lại khu vực mỗi lần vẽ. */
const NO_PLACES: readonly PlaceWithRelations[] = [];

/** Các quán đã xem ở vùng hẹp hơn; chỉ có hiệu lực với đúng khu vực vừa mở rộng tới (P25). */
interface SeenPlaces {
  scopeKey: string;
  ids: ReadonlySet<string>;
}

/**
 * Trang vuốt thẻ (U14–U17, mục 6.5 PLAN-UI-1.md): lọc theo nhóm và nhãn, vuốt phải +1 / trái −1
 * điểm hứng thú, sao = Yêu thích. Không có thanh dưới; một lần xem kéo dài tới khi về trang chủ
 * (P35). Không loại quán "Đã đi" (U15). Bộ thẻ chỉ gồm quán trong khu vực đang xem; vuốt hết rồi bấm
 * "Tìm xa thêm" thì bộ thẻ mới chỉ gồm quán mới mở thêm (P24, P25 PLAN-Y2.md). Đang xem quán cả nước
 * mà app tìm lại vị trí thì giữ nguyên bộ thẻ cho tới khi có vị trí (P42).
 */
export function SwipePage(): React.JSX.Element {
  const isOnline = useOnlineStatus();
  const placesQuery = usePlaces();
  const places = placesQuery.data;

  const [seed, setSeed] = useState(() => createRandomSeed());
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [infoPlaceId, setInfoPlaceId] = useState<string | null>(null);
  const [seenPlaces, setSeenPlaces] = useState<SeenPlaces | null>(null);

  const placesById = useMemo(
    () => new Map((places ?? []).map((place) => [place.id, place])),
    [places],
  );

  const matchingPlaces = useMemo(
    () =>
      filterPlaces(
        places ?? NO_PLACES,
        { query: '', tagIds, status: 'all', categoryIds: categoryId ? [categoryId] : [] },
        new Map(),
      ),
    [places, tagIds, categoryId],
  );

  const { scope: sharedScope, expandTo } = usePlaceScope();
  const [shownScope, setShownScope] = useState(sharedScope);
  const scope = holdScope(shownScope, sharedScope);
  if (scope !== shownScope) {
    setShownScope(scope);
  }
  const { inside, nextLayer } = useScopedPlaces(matchingPlaces, scope);
  const currentScopeKey = scopeKey(scope);
  const seenIds = seenPlaces?.scopeKey === currentScopeKey ? seenPlaces.ids : null;
  const initialPlaceIds = useMemo(
    () => inside.filter((place) => !seenIds?.has(place.id)).map((place) => place.id),
    [inside, seenIds],
  );

  let emptyReason: EmptyDeckReason | null = null;
  if (places?.length === 0) {
    emptyReason = 'no-places';
  } else if (initialPlaceIds.length === 0) {
    emptyReason = matchingPlaces.length > 0 ? 'no-area' : 'no-match';
  }

  function restart(): void {
    setSeenPlaces(null);
    setSeed(createRandomSeed());
  }

  function handleExpand(layer: number): void {
    if (scope.kind === 'near') {
      setSeenPlaces({
        scopeKey: scopeKey({ ...scope, layer }),
        ids: new Set(inside.map((place) => place.id)),
      });
      expandTo(layer);
    }
  }

  // Đổi seed, khu vực hoặc bộ lọc = bộ thẻ mới (khoá đổi → SwipeDeckView dựng lại từ đầu).
  const deckKey = `${seed}|${currentScopeKey}|${categoryId ?? 'all'}|${[...tagIds].sort().join(',')}`;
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
        key={deckKey}
        initialPlaceIds={initialPlaceIds}
        seed={seed}
        placesById={placesById}
        emptyReason={emptyReason}
        isOnline={isOnline}
        nextLayer={nextLayer}
        onExpand={handleExpand}
        onRestart={restart}
        onOpenInfo={setInfoPlaceId}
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
            <CategoryFilterBar
              selected={categoryId}
              onChange={(nextCategoryId) => {
                setSeenPlaces(null);
                setCategoryId(nextCategoryId);
              }}
            />
            <TagFilterBar
              selected={tagIds}
              onChange={(nextTagIds) => {
                setSeenPlaces(null);
                setTagIds(nextTagIds);
              }}
            />
          </div>
          {renderDeck()}
        </div>
      </IonContent>
      <PlaceInfoSheet place={infoPlace} onDidDismiss={() => setInfoPlaceId(null)} theme="swipe" />
    </IonPage>
  );
}
