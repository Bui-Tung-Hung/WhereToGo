import {
  IonBackButton,
  IonBadge,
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
import { useNavigate, useParams } from 'react-router-dom';
import { toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { formatDateTime } from '../../shared/time/dateTime';
import { usePlace } from '../places/placeQueries';
import { getUserLabel } from '../users/userLabels';
import { useUserLabels } from '../users/userQueries';
import { VERSION_REASON_LABELS } from './types';
import { usePlaceVersions } from './versionQueries';

/**
 * Lịch sử phiên bản của một quán (P9 PLAN-SELFHOST-2C.md), chỉ manager/admin: mới nhất trước,
 * mỗi dòng "Bản N · <lý do>", người tạo, lúc tạo; bản mới nhất có nhãn "Hiện tại". Bấm một dòng
 * để xem bản đó và khôi phục.
 */
export function PlaceHistoryPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const placeQuery = usePlace(id);
  const versionsQuery = usePlaceVersions(id);
  const versions = versionsQuery.data ?? [];
  const labelsQuery = useUserLabels(versions.map((version) => version.createdBy));

  function renderContent(): React.JSX.Element {
    if (versionsQuery.isError && !versionsQuery.data) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được lịch sử"
          message={toUserMessage(versionsQuery.error)}
        />
      );
    }
    if (!versionsQuery.data) {
      return <p className="wtg-caption">Đang tải…</p>;
    }
    if (versions.length === 0) {
      return <p className="wtg-caption">Quán này chưa có phiên bản nào.</p>;
    }
    return (
      <IonList>
        {versions.map((version, index) => (
          <IonItem
            key={version.id}
            button
            onClick={() => navigate(`/places/${id}/versions/${version.id}`)}
          >
            <IonLabel>
              <h2>
                Bản {version.versionNo} · {VERSION_REASON_LABELS[version.reason]}
              </h2>
              <p className="wtg-caption">
                {getUserLabel(labelsQuery.data, version.createdBy)} ·{' '}
                {formatDateTime(version.createdAt)}
              </p>
            </IonLabel>
            {index === 0 && (
              <IonBadge slot="end" color="success">
                Hiện tại
              </IonBadge>
            )}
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
            <IonBackButton defaultHref={`/places/${id}`} text="Quán" />
          </IonButtons>
          <IonTitle>Lịch sử phiên bản</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="wtg-page">
          {placeQuery.data && <p className="wtg-caption">{placeQuery.data.name}</p>}
          {renderContent()}
        </div>
      </IonContent>
    </IonPage>
  );
}
