import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { alertCircleOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { formatDateTime } from '../../shared/time/dateTime';
import { getUserLabel } from '../users/userLabels';
import { useUserLabels } from '../users/userQueries';
import { useDeletedPlaces } from './reviewQueries';

/**
 * Quán đã xoá (P10 PLAN-SELFHOST-2C.md), chỉ manager/admin: mới xoá nhất trước, kèm lúc xoá và
 * người xoá. Bấm một dòng để mở trang chi tiết, nơi khung "Duyệt quán" có nút "Khôi phục".
 */
export function DeletedPlacesPage(): React.JSX.Element {
  const navigate = useNavigate();
  const placesQuery = useDeletedPlaces();
  const places = placesQuery.data ?? [];
  const labelsQuery = useUserLabels(places.map((place) => place.deletedBy));

  function renderContent(): React.JSX.Element {
    if (placesQuery.isError && !placesQuery.data) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được danh sách"
          message={toUserMessage(placesQuery.error)}
        />
      );
    }
    if (!placesQuery.data) {
      return <p className="wtg-caption">Đang tải…</p>;
    }
    if (places.length === 0) {
      return <p className="wtg-caption">Không có quán nào bị xoá.</p>;
    }
    return (
      <IonList>
        {places.map((place) => (
          <IonItem key={place.id} button onClick={() => navigate(`/places/${place.id}`)}>
            <IonLabel>
              <h2>{place.name}</h2>
              <p className="wtg-caption">
                Xoá lúc {formatDateTime(place.deletedAt)} bởi{' '}
                {getUserLabel(labelsQuery.data, place.deletedBy)}
              </p>
            </IonLabel>
          </IonItem>
        ))}
      </IonList>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/settings" text="Cài đặt" />
          </IonButtons>
          <IonTitle>Quán đã xoá</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="wtg-page">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
}
