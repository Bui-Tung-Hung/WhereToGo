import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar,
  type RefresherCustomEvent,
} from '@ionic/react';
import { alertCircleOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { formatDateTime } from '../../shared/time/dateTime';
import { useAuditLog } from './auditQueries';

/**
 * Nhật ký (P12 PLAN-SELFHOST-2C.md), chỉ admin: mới nhất trước, mỗi lần 50 dòng, nút "Tải thêm"
 * khi còn. Dòng có quán thì bấm để mở quán. Kéo xuống để tải lại.
 */
export function AuditLogPage(): React.JSX.Element {
  const navigate = useNavigate();
  const auditQuery = useAuditLog();
  const entries = auditQuery.data?.pages.flat() ?? [];

  async function handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await auditQuery.refetch();
    event.detail.complete();
  }

  function renderContent(): React.JSX.Element {
    if (auditQuery.isError && !auditQuery.data) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được nhật ký"
          message={toUserMessage(auditQuery.error)}
        />
      );
    }
    if (!auditQuery.data) {
      return <p className="wtg-caption">Đang tải…</p>;
    }
    if (entries.length === 0) {
      return <p className="wtg-caption">Chưa có dòng nhật ký nào.</p>;
    }
    return (
      <>
        <IonList>
          {entries.map((entry) => {
            const placeId = entry.placeId;
            return (
              <IonItem
                key={entry.id}
                button={placeId !== null}
                detail={placeId !== null}
                onClick={placeId !== null ? () => navigate(`/places/${placeId}`) : undefined}
              >
                <IonLabel className="ion-text-wrap">
                  <p>{entry.summary}</p>
                  <p className="wtg-caption">{formatDateTime(entry.createdAt)}</p>
                </IonLabel>
              </IonItem>
            );
          })}
        </IonList>
        {auditQuery.hasNextPage && (
          <div className="wtg-group">
            <IonButton
              className="wtg-tap-target"
              expand="block"
              fill="outline"
              disabled={auditQuery.isFetchingNextPage}
              onClick={() => void auditQuery.fetchNextPage()}
            >
              Tải thêm
            </IonButton>
          </div>
        )}
      </>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/settings" text="Cài đặt" />
          </IonButtons>
          <IonTitle>Nhật ký</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <IonRefresher
          slot="fixed"
          onIonRefresh={(event: RefresherCustomEvent) => void handleRefresh(event)}
        >
          <IonRefresherContent />
        </IonRefresher>
        <div className="wtg-page">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
}
