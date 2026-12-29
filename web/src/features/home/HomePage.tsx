import {
  IonContent,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  type RefresherCustomEvent,
} from '@ionic/react';
import { useQueryClient } from '@tanstack/react-query';
import { addCircleOutline, mapOutline } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../shared/components/EmptyState';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { useCategories } from '../categories/categoryQueries';
import {
  countPlacesByCategory,
  recentPhotosForCategory,
  resolvePlaceCategories,
  sortCategoriesForHome,
} from '../categories/categoryRules';
import { ConnectionBanner } from '../connection/ConnectionBanner';
import { useConnection } from '../connection/useConnection';
import { useViewedPlaces } from '../personal-view/useViewedPlaces';
import { PlaceInfoSheet } from '../places/PlaceInfoSheet';
import { usePlaces } from '../places/placeQueries';
import { PlacesLoadState } from '../places/PlacesLoadState';
import { QUERY_KEYS } from '../places/queryKeys';
import type { PlaceWithRelations } from '../places/types';
import { emptyScopeTitle } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { useScopedPlaces } from '../place-scope/useScopedPlaces';
import { CategoryCard } from './CategoryCard';
import { getSessionDailyPick } from './dailyPick';
import { DailyPickCard } from './DailyPickCard';
import { EmptyAreaCard } from './EmptyAreaCard';
import { HomeCardLayout } from './HomeCardLayout';
import { HomeDock } from './HomeDock';
import { HomeHeader } from './HomeHeader';
import { CLUSTER_PHOTO_LIMIT } from './PhotoCluster';
import { NearbyCard } from './NearbyCard';
import { NoPersonalCard } from './NoPersonalCard';
import './home.css';

/** Dùng khi chưa tải xong, giữ một tham chiếu để không tính lại khu vực mỗi lần vẽ. */
const NO_PLACES: readonly PlaceWithRelations[] = [];

/**
 * Trang chủ (U1–U5, mục 6.3 PLAN-UI-1.md): thẻ "Hôm nay thử quán này", một thẻ cho mỗi nhóm
 * (nhiều địa điểm nhất trước — M2), thẻ Gần tôi; thanh dưới có Tìm kiếm, ＋, Vuốt chọn quán. Mọi thẻ
 * chỉ tính quán trong khu vực đang xem (P18 PLAN-Y2.md) và theo lựa chọn Toàn bộ / Cá nhân (P8 PLAN-Y7.md).
 * Máy chủ nghỉ thì có dòng báo; điện thoại mất mạng thì chỉ có biểu tượng ở header (P32 PLAN-Y11.md).
 */
export function HomePage(): React.JSX.Element {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isOnline = useOnlineStatus();
  const { status: connectionStatus } = useConnection();
  const { data: places } = usePlaces();
  const { data: categories = [] } = useCategories();

  // Giữ id (không giữ object) để bảng luôn thấy bản mới nhất của quán; chỉ về null khi đã đóng hẳn.
  const [sheetPlaceId, setSheetPlaceId] = useState<string | null>(null);
  const sheetPlace = places?.find((place) => place.id === sheetPlaceId) ?? null;

  const { scope, expandTo, openPicker, refreshPosition } = usePlaceScope();
  const viewedPlaces = useViewedPlaces(places ?? NO_PLACES);
  const { inside, nextLayer } = useScopedPlaces(viewedPlaces);
  const isLocating = scope.kind === 'locating';

  // Đang chờ vị trí thì chưa bốc: bốc trên danh sách rỗng sẽ quên mất quán đã bốc trong phiên.
  const dailyPick = useMemo(
    () => (isLocating ? null : getSessionDailyPick(inside)),
    [isLocating, inside],
  );

  const homeCategories = useMemo(() => {
    const counts = countPlacesByCategory(inside);
    return sortCategoriesForHome(categories, counts).map((category) => ({
      category,
      count: counts.get(category.id) ?? 0,
      photos: recentPhotosForCategory(inside, category.id, CLUSTER_PHOTO_LIMIT),
    }));
  }, [inside, categories]);

  async function handleRefresh(event: RefresherCustomEvent): Promise<void> {
    refreshPosition();
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.places }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.categories }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tags }),
    ]);
    event.detail.complete();
  }

  /** Quán gợi ý hôm nay; không có quán nào để gợi ý thì thẻ nói lý do. */
  function renderFirstCard(): React.JSX.Element {
    if (dailyPick) {
      return (
        <DailyPickCard
          place={dailyPick}
          categories={resolvePlaceCategories(dailyPick, categories)}
          onOpen={() => setSheetPlaceId(dailyPick.id)}
        />
      );
    }
    if (viewedPlaces.length === 0) {
      return <NoPersonalCard />;
    }
    return (
      <EmptyAreaCard
        title={emptyScopeTitle(scope)}
        nextLayer={nextLayer}
        onExpand={expandTo}
        onChangeArea={openPicker}
      />
    );
  }

  function renderContent(): React.JSX.Element {
    if (places === undefined) {
      return <PlacesLoadState />;
    }

    if (places.length === 0) {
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

    if (isLocating) {
      return (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
          <IonSpinner aria-label="Đang xác định vị trí" />
        </div>
      );
    }

    return (
      <div className="wtg-home-list">
        {renderFirstCard()}
        {homeCategories.length === 0 ? (
          <HomeCardLayout
            icon={addCircleOutline}
            label="Chưa có nhóm nào"
            prompt="Tạo nhóm để sắp xếp địa điểm"
            aside={null}
            ariaLabel="Chưa có nhóm nào. Tạo nhóm để sắp xếp địa điểm"
            onOpen={() => navigate('/settings/categories')}
            cascadeIndex={1}
          />
        ) : (
          homeCategories.map(({ category, count, photos }, index) => (
            <CategoryCard
              key={category.id}
              category={category}
              count={count}
              photos={photos}
              cascadeIndex={index + 1}
            />
          ))
        )}
        <NearbyCard cascadeIndex={Math.max(homeCategories.length, 1) + 1} />
      </div>
    );
  }

  return (
    <IonPage className="wtg-theme-home">
      <HomeHeader />
      <IonContent>
        <IonRefresher
          slot="fixed"
          onIonRefresh={(event: RefresherCustomEvent) => void handleRefresh(event)}
        >
          <IonRefresherContent />
        </IonRefresher>
        {connectionStatus === 'server_down' && (
          <div style={{ marginBottom: 14 }}>
            <ConnectionBanner />
          </div>
        )}
        {renderContent()}
      </IonContent>
      <HomeDock />
      <PlaceInfoSheet place={sheetPlace} onDidDismiss={() => setSheetPlaceId(null)} theme="home" />
    </IonPage>
  );
}
