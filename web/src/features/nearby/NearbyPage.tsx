import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar,
  type RefresherCustomEvent,
} from '@ionic/react';
import { addOutline, peopleOutline } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import type { LatLng } from '../../shared/geo/distance';
import { useMediaQuery } from '../../shared/hooks/useMediaQuery';
import { useOnPageOpen } from '../../shared/hooks/useOnPageOpen';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { resolveCategoryIcon } from '../categories/categoryIcons';
import { useCategories } from '../categories/categoryQueries';
import { resolvePlaceCategories } from '../categories/categoryRules';
import { ConnectionBanner } from '../connection/ConnectionBanner';
import { useConnection } from '../connection/useConnection';
import { useFitSplit } from '../facet-filter/useFitSplit';
import { useScopedFit, type ScopedFit } from '../facet-filter/useScopedFit';
import { addPerson, createCompanion, startingPeople } from '../group/groupPeople';
import { GroupSheet } from '../group/GroupSheet';
import type { MapPin } from '../map/PlacePin';
import { PlaceMap } from '../map/PlaceMap';
import type { MapStatus } from '../map/useMapInstance';
import { PersonalViewChip } from '../personal-view/PersonalViewChip';
import { usePersonalView } from '../personal-view/usePersonalView';
import { useViewedPlaces } from '../personal-view/useViewedPlaces';
import { LocationBar } from '../place-scope/LocationBar';
import { groupLabel, locationOf, type GroupPerson } from '../place-scope/placeScope';
import { useHeldScope } from '../place-scope/useHeldScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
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
const NO_PEOPLE: readonly GroupPerson[] = [];

/** `true` từ lần đầu `isShown` là `true` rồi giữ luôn, để phần đã mở không bị dựng lại khi quay về. */
function useHasBeenShown(isShown: boolean): boolean {
  const [hasBeenShown, setHasBeenShown] = useState(isShown);
  if (isShown && !hasBeenShown) {
    setHasBeenShown(true);
  }
  return hasBeenShown || isShown;
}

/**
 * Các ghim của những quán có vị trí trong khu vực, mang biểu tượng của nhóm đầu tiên (P13); quán chưa rõ
 * thì ghim mờ (P29 PLAN-Y8.md).
 */
function usePins({ matching, unclear }: ScopedFit): readonly MapPin[] {
  const { data: categories } = useCategories();
  const matchingPlaces = matching.inside;
  const unclearPlaces = unclear.inside;
  return useMemo(() => {
    function toPins(places: readonly PlaceWithRelations[], isUnclear: boolean): MapPin[] {
      return places.flatMap((place) => {
        const position = locationOf(place);
        const [firstCategory] = resolvePlaceCategories(place, categories ?? []);
        const icon = resolveCategoryIcon(firstCategory?.icon ?? null);
        return position ? [{ placeId: place.id, name: place.name, icon, position, isUnclear }] : [];
      });
    }
    return [...toPins(matchingPlaces, false), ...toPins(unclearPlaces, true)];
  }, [matchingPlaces, unclearPlaces, categories]);
}

/** Nhóm đang sửa: danh sách nháp, và đang chấm trên bản đồ hay đang mở bảng "Ai cùng đi?". */
interface GroupDraft {
  people: readonly GroupPerson[];
  isPicking: boolean;
}

interface GroupDraftControls {
  /** `null` khi không sửa nhóm. */
  draft: GroupDraft | null;
  /** Mở bảng với nhóm đang có, hoặc với "Tôi" (P21). */
  open: () => void;
  /** Đổi danh sách: khu vực của cả app đổi theo ngay (P26), rồi hiện bảng. */
  change: (people: readonly GroupPerson[]) => void;
  /** Đóng bảng để chấm trên bản đồ, hoặc bỏ chấm để về lại bảng (P23). */
  setPicking: (isPicking: boolean) => void;
  close: () => void;
}

/**
 * Giữ danh sách nháp trong lúc sửa nhóm, dùng chung cho bảng và chế độ chấm. Cần bản nháp vì nhóm chỉ còn
 * "Tôi" hoặc không còn ai thì khu vực đã về "gần tôi"; không nhớ thì "Tôi" vừa xoá lại tự hiện ra.
 * Đang chấm mà đổi nơi xem ở đầu trang thì nhóm hết (P26), nên bản nháp cũng bỏ.
 */
function useGroupDraft(): GroupDraftControls {
  const { choice, position, chooseGroup } = usePlaceScope();
  const [draft, setDraft] = useState<GroupDraft | null>(null);
  const hasCompanion = draft?.people.some((person) => !person.isMe) ?? false;
  if (hasCompanion && choice.center.kind !== 'group') {
    setDraft(null);
  }
  return {
    draft,
    open: () => setDraft({ people: startingPeople(choice, position), isPicking: false }),
    change: (people) => {
      setDraft({ people, isPicking: false });
      chooseGroup(people);
    },
    setPicking: (isPicking) => setDraft((current) => current && { ...current, isPicking }),
    close: () => setDraft(null),
  };
}

/**
 * Trang Gần tôi (P9–P19 PLAN-Y4.md): bản đồ quán quanh khu vực đang xem, đổi qua lại với danh sách.
 * Nhóm, bộ lọc và lựa chọn Toàn bộ / Cá nhân (P8 PLAN-Y7.md) dùng chung cho cả hai. Mất mạng từ đầu hoặc bản đồ không mở được thì hiện
 * danh sách. Phần nào đã mở thì giữ nguyên và chỉ ẩn đi, nên đổi qua lại không tải lại bản đồ, không
 * mất chữ đang tìm. Máy chủ nghỉ thì vẫn mở ở bản đồ, vì bản đồ lấy từ nơi khác (P41 PLAN-Y11.md). Nút
 * "+ Thêm người" trên bản đồ để tìm quán ở giữa cả nhóm (P20–P28).
 */
export function NearbyPage(): React.JSX.Element {
  const isOnline = useOnlineStatus();
  const { status: connectionStatus, recheck } = useConnection();
  const isDark = useMediaQuery('(prefers-color-scheme: dark)');
  const refresh = useRefreshPlaces();
  const placesQuery = usePlaces();
  const places = placesQuery.data;
  const { choice, position, expandTo } = usePlaceScope();
  const scope = useHeldScope();

  const [view, setView] = useState<'map' | 'list'>(isOnline ? 'map' : 'list');
  const [mapStatus, setMapStatus] = useState<MapStatus>('loading');
  const [mapAttempt, setMapAttempt] = useState(0);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [openPlaceId, setOpenPlaceId] = useState<string | null>(null);
  const group = useGroupDraft();
  const people = choice.center.kind === 'group' ? choice.center.people : NO_PEOPLE;

  const isMapStarted = useHasBeenShown(view === 'map');
  const hasMapFailed = mapStatus === 'failed';
  const isMapShown = view === 'map' && !hasMapFailed;
  const isListStarted = useHasBeenShown(!isMapShown);
  const canSwitchView = !hasMapFailed && (isOnline || isMapStarted);
  // Bản đồ hỏng giữa lúc chấm thì về lại bảng, ở đó còn cách nhập địa chỉ.
  const isPicking = mapStatus === 'ready' && group.draft?.isPicking === true;

  const { isPersonal } = usePersonalView();
  const viewedPlaces = useViewedPlaces(places ?? NO_PLACES);
  const categoryPlaces = useMemo(
    () =>
      filterPlaces(
        viewedPlaces,
        { query: '', status: 'all', categoryIds: categoryId ? [categoryId] : [] },
        NO_TAG_NAMES,
      ),
    [viewedPlaces, categoryId],
  );
  const fit = useFitSplit(categoryPlaces, categoryId);
  const scopedFit = useScopedFit(fit, scope);
  const pins = usePins(scopedFit);
  const openPlace = places?.find((place) => place.id === openPlaceId) ?? null;

  function retryMap(): void {
    setMapStatus('loading');
    setMapAttempt((attempt) => attempt + 1);
    setView('map');
  }

  /** Máy chủ nghỉ thì kiểm lại máy chủ; chạy rồi thì app tự tải lại mọi thứ. */
  function retryPlaces(): void {
    void (connectionStatus === 'server_down' ? recheck() : placesQuery.refetch());
  }

  /** Có mạng thì trang mở ở bản đồ, mất mạng thì mở ở danh sách (P9). */
  function showFirstView(): void {
    group.close();
    if (isOnline && hasMapFailed) {
      retryMap();
    } else {
      setView(isOnline ? 'map' : 'list');
    }
  }
  useOnPageOpen(showFirstView);

  function addPickedPoint(location: LatLng): void {
    const person = createCompanion(location, 'Điểm chấm trên bản đồ');
    group.change(addPerson(group.draft?.people ?? NO_PEOPLE, person));
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" text="" />
          </IonButtons>
          <IonTitle>{people.length > 0 ? groupLabel(people) : 'Gần tôi'}</IonTitle>
          {canSwitchView && !isPicking && (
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
        <LocationBar end={<PersonalViewChip />} />
        <NearbyFilters categoryId={categoryId} onCategoryChange={setCategoryId} />
        <ConnectionBanner />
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
              people={people}
              picking={
                isPicking
                  ? { onPick: addPickedPoint, onCancel: () => group.setPicking(false) }
                  : null
              }
              selectedPlaceId={openPlaceId}
              onSelect={setOpenPlaceId}
              onStatusChange={setMapStatus}
            >
              {mapStatus === 'ready' && !isPicking && (
                <button
                  type="button"
                  className="wtg-map-button wtg-map__group"
                  onClick={group.open}
                >
                  <IonIcon
                    icon={people.length > 0 ? peopleOutline : addOutline}
                    aria-hidden="true"
                  />
                  {people.length > 0 ? `${people.length} người` : 'Thêm người'}
                </button>
              )}
            </PlaceMap>
            {!isPicking && (
              <NearbyMapPanel
                state={mapPanelState({
                  connectionStatus,
                  placeCount: places?.length ?? null,
                  isPersonal,
                  viewedCount: viewedPlaces.length,
                  loadError: placesQuery.error,
                  scope,
                  filtered: [...fit.matching, ...fit.unclear],
                  pinCount: pins.length,
                  hasUnclearPin: pins.some((pin) => pin.isUnclear),
                  nextLayer: scopedFit.nextLayer,
                })}
                onExpand={expandTo}
                onRetry={retryPlaces}
              />
            )}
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
            <PlaceListContent mode="nearby" categoryId={categoryId} />
          </div>
        )}

        {!isMapShown && <AddPlaceFab />}
      </IonContent>
      <PlaceInfoSheet place={openPlace} onDidDismiss={() => setOpenPlaceId(null)} theme="home" />
      <GroupSheet
        isOpen={group.draft !== null && !isPicking}
        people={group.draft?.people ?? NO_PEOPLE}
        onChange={group.change}
        canPickOnMap={mapStatus === 'ready'}
        onPickOnMap={() => group.setPicking(true)}
        onClose={group.close}
      />
    </IonPage>
  );
}
