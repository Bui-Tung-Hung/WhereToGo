import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar,
  type RefresherCustomEvent,
} from '@ionic/react';
import { OfflineBanner } from '../../shared/components/OfflineBanner';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { LocationBar } from '../place-scope/LocationBar';
import { AddPlaceFab } from './AddPlaceFab';
import { PlaceListContent } from './PlaceListContent';
import { useRefreshPlaces } from './useRefreshPlaces';

export interface PlaceListPageProps {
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

/**
 * Trang danh sách địa điểm (mục 6.6 PLAN.md), mở từ trang chủ nên có nút quay lại; dùng tạm cho Tìm
 * kiếm, Yêu thích và thẻ nhóm (mục 5 PLAN-UI-1.md). Trang Gần tôi có khung riêng (`NearbyPage`), dùng
 * chung `PlaceListContent`.
 */
export function PlaceListPage({
  title,
  presetCategoryId,
  favoritesOnly,
  emptyTitle,
  emptyMessage,
}: PlaceListPageProps): React.JSX.Element {
  const isOnline = useOnlineStatus();
  const refresh = useRefreshPlaces();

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
          onIonRefresh={(event: RefresherCustomEvent) => void refresh(event)}
        >
          <IonRefresherContent />
        </IonRefresher>

        {!isOnline && <OfflineBanner />}

        <PlaceListContent
          mode="explore"
          categoryId={presetCategoryId}
          favoritesOnly={favoritesOnly}
          emptyTitle={emptyTitle}
          emptyMessage={emptyMessage}
        />

        <AddPlaceFab />
      </IonContent>
    </IonPage>
  );
}
