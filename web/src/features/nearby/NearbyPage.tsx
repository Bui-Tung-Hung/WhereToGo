import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar,
  useIonRouter,
  useIonViewWillEnter,
  type RefresherCustomEvent,
} from '@ionic/react';
import { useMemo, useState } from 'react';
import { OfflineBanner } from '../../shared/components/OfflineBanner';
import { useMediaQuery } from '../../shared/hooks/useMediaQuery';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import type { PriceSegment } from '../../shared/money/priceSegments';
import { resolveCategoryIcon } from '../categories/categoryIcons';
import { useCategories } from '../categories/categoryQueries';
import { resolvePlaceCategories } from '../categories/categoryRules';
import type { MapPin } from '../map/PlacePin';
import { PlaceMap } from '../map/PlaceMap';
import type { MapStatus } from '../map/useMapInstance';
import { LocationBar } from '../place-scope/LocationBar';
import { locationOf } from '../place-scope/placeScope';
import { useHeldScope } from '../place-scope/useHeldScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { useScopedPlaces } from '../place-scope/useScopedPlaces';
import { AddPlaceFab } from '../places/AddPlaceFab';
import { filterPlaces } from '../places/placeFilters';
import { PlaceInfoSheet } from '../places/PlaceInfoSheet';
import { PlaceListContent } from '../places/PlaceListContent';
import { usePlaces } from '../places/placeQueries';
import type { PlaceWithRelations } from '../places/types';
import { useRefreshPlaces } from '../places/useRefreshPlaces';
import { mapPanelState } from './mapPanel';
import { NearbyFilters } from './NearbyFilters';
import { NearbyMapPanel } from './NearbyMapPanel';
import './nearby.css';

/** Dùng khi chưa tải xong, giữ một tham chiếu để không tính lại ghim mỗi lần vẽ. */
const NO_PLACES: readonly PlaceWithRelations[] = [];
const NO_TAG_NAMES: ReadonlyMap<string, string> = new Map();

/** `true` từ lần đầu `isShown` là `true` rồi giữ luôn, để phần đã mở không bị dựng lại khi quay về. */
function useHasBeenShown(isShown: boolean): boolean {
  const [hasBeenShown, setHasBeenShown] = useState(isShown);
  if (isShown && !hasBeenShown) {
    setHasBeenShown(true);
  }
  return hasBeenShown || isShown;
}

/**
 * Gọi `onOpen` mỗi lần người dùng mở trang. Bấm ‹ thì Ionic chỉ ẩn trang và giữ nguyên trạng thái, nên
 * lần mở sau phải tự đưa về ban đầu. Quay lại từ trang mở sau nó (trang chi tiết) thì không tính.
 */
function useOnPageOpen(onOpen: () => void): void {
  const { routeAction } = useIonRouter().routeInfo;
  useIonViewWillEnter(() => {
    if (routeAction === 'push') {
      onOpen();
    }
  }, [routeAction, onOpen]);
}

/** Các ghim của những quán có vị trí, mang biểu tượng của nhóm đầu tiên (P13). */
function usePins(places: readonly PlaceWithRelations[]): readonly MapPin[] {
  const { data: categories } = useCategories();
  return useMemo(
    () =>
      places.flatMap((place) => {
        const position = locationOf(place);
        const [firstCategory] = resolvePlaceCategories(place, categories ?? []);
        const icon = resolveCategoryIcon(firstCategory?.icon ?? null);
        return position ? [{ placeId: place.id, name: place.name, icon, position }] : [];
      }),
    [places, categories],
  );
}

/**
 * Trang Gần tôi (P9–P19 PLAN-Y4.md): bản đồ quán quanh khu vực đang xem, đổi qua lại với danh sách.
 * Bộ lọc nhóm và tầm giá dùng chung cho cả hai. Mất mạng từ đầu hoặc bản đồ không mở được thì hiện
 * danh sách. Phần nào đã mở thì giữ nguyên và chỉ ẩn đi, nên đổi qua lại không tải lại bản đồ, không
 * mất chữ đang tìm.
 */
export function NearbyPage(): React.JSX.Element {
  const isOnline = useOnlineStatus();
  const isDark = useMediaQuery('(prefers-color-scheme: dark)');
  const refresh = useRefreshPlaces();
  const placesQuery = usePlaces();
  const places = placesQuery.data;
  const { position, expandTo } = usePlaceScope();
  const scope = useHeldScope();

  const [view, setView] = useState<'map' | 'list'>(isOnline ? 'map' : 'list');
  const [mapStatus, setMapStatus] = useState<MapStatus>('loading');
  const [mapAttempt, setMapAttempt] = useState(0);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [priceSegment, setPriceSegment] = useState<PriceSegment | null>(null);
  const [openPlaceId, setOpenPlaceId] = useState<string | null>(null);

  const isMapStarted = useHasBeenShown(view === 'map');
  const hasMapFailed = mapStatus === 'failed';
  const isMapShown = view === 'map' && !hasMapFailed;
  const isListStarted = useHasBeenShown(!isMapShown);
  const canSwitchView = !hasMapFailed && (isOnline || isMapStarted);

  const matching = useMemo(
    () =>
      filterPlaces(
        places ?? NO_PLACES,
        {
          query: '',
          tagIds: [],
          status: 'all',
          categoryIds: categoryId ? [categoryId] : [],
          priceSegment,
        },
        NO_TAG_NAMES,
      ),
    [places, categoryId, priceSegment],
  );
  const { inside, nextLayer } = useScopedPlaces(matching, scope);
  const pins = usePins(inside);
  const openPlace = places?.find((place) => place.id === openPlaceId) ?? null;

  function retryMap(): void {
    setMapStatus('loading');
    setMapAttempt((attempt) => attempt + 1);
    setView('map');
  }

  /** Có mạng thì trang mở ở bản đồ, mất mạng thì mở ở danh sách (P9). */
  function showFirstView(): void {
    if (isOnline && hasMapFailed) {
      retryMap();
    } else {
      setView(isOnline ? 'map' : 'list');
    }
  }
  useOnPageOpen(showFirstView);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" text="" />
          </IonButtons>
          <IonTitle>Gần tôi</IonTitle>
          {canSwitchView && (
            <IonButtons slot="end">
              <IonButton
                className="wtg-tap-target"
                onClick={() => setView(isMapShown ? 'list' : 'map')}
              >
                {isMapShown ? 'Danh sách' : 'Bản đồ'}
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
        <LocationBar />
        <NearbyFilters
          priceSegment={priceSegment}
          onPriceSegmentChange={setPriceSegment}
          categoryId={categoryId}
          onCategoryChange={setCategoryId}
        />
        {!isOnline && <OfflineBanner />}
      </IonHeader>
      <IonContent scrollY={!isMapShown}>
        {isMapStarted && (
          <div
            slot="fixed"
            className={`wtg-nearby-map${isMapShown ? '' : ' wtg-nearby-map--hidden'}`}
          >
            <PlaceMap
              key={mapAttempt}
              theme={isDark ? 'dark' : 'light'}
              scope={scope}
              pins={pins}
              userPosition={position}
              selectedPlaceId={openPlaceId}
              onSelect={setOpenPlaceId}
              onStatusChange={setMapStatus}
            />
            <NearbyMapPanel
              state={mapPanelState({
                isOnline,
                placeCount: places?.length ?? null,
                loadError: placesQuery.error,
                scope,
                matching,
                pinCount: pins.length,
                nextLayer,
              })}
              onExpand={expandTo}
              onRetry={() => void placesQuery.refetch()}
            />
          </div>
        )}

        <IonRefresher
          slot="fixed"
          disabled={isMapShown}
          onIonRefresh={(event: RefresherCustomEvent) => void refresh(event)}
        >
          <IonRefresherContent />
        </IonRefresher>

        {isListStarted && (
          <div style={{ display: isMapShown ? 'none' : undefined }}>
            {hasMapFailed && (
              <div className="wtg-nearby-failed" role="alert">
                <span>Không mở được bản đồ.</span>
                {isOnline && (
                  <IonButton className="wtg-tap-target" fill="outline" onClick={retryMap}>
                    Thử lại
                  </IonButton>
                )}
              </div>
            )}
            <PlaceListContent mode="nearby" categoryId={categoryId} priceSegment={priceSegment} />
          </div>
        )}

        {!isMapShown && <AddPlaceFab />}
      </IonContent>
      <PlaceInfoSheet place={openPlace} onDidDismiss={() => setOpenPlaceId(null)} theme="home" />
    </IonPage>
  );
}
