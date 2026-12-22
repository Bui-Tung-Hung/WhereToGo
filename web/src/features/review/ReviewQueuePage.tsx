import {
  IonBackButton,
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
import { usePendingProposals } from '../proposals/proposalQueries';
import { PROPOSAL_KIND_LABELS } from '../proposals/types';
import { getUserLabel } from '../users/userLabels';
import { useUserLabels } from '../users/userQueries';
import { usePendingPlaces } from './reviewQueries';

/**
 * Hàng chờ duyệt (P3 PLAN-SELFHOST-2C.md), chỉ manager/admin: "Quán mới chờ duyệt" (bấm mở trang
 * chi tiết, nơi khung "Duyệt quán" có Duyệt / Từ chối) và "Đề xuất đang chờ" (bấm mở trang đề
 * xuất), cũ nhất trước. Kéo xuống để tải lại cả hai.
 */
export function ReviewQueuePage(): React.JSX.Element {
  const navigate = useNavigate();
  const placesQuery = usePendingPlaces();
  const proposalsQuery = usePendingProposals();
  const places = placesQuery.data ?? [];
  const proposals = proposalsQuery.data ?? [];
  const labelsQuery = useUserLabels([
    ...places.map((place) => place.userId),
    ...proposals.map((proposal) => proposal.createdBy),
  ]);

  async function handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await Promise.all([placesQuery.refetch(), proposalsQuery.refetch()]);
    event.detail.complete();
  }

  function caption(userId: string, createdAt: string): string {
    return `${getUserLabel(labelsQuery.data, userId)} · ${formatDateTime(createdAt)}`;
  }

  function renderContent(): React.JSX.Element {
    const error = placesQuery.error ?? proposalsQuery.error;
    if (error && (!placesQuery.data || !proposalsQuery.data)) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được hàng chờ"
          message={toUserMessage(error)}
        />
      );
    }
    if (!placesQuery.data || !proposalsQuery.data) {
      return <p className="wtg-caption">Đang tải…</p>;
    }
    if (places.length === 0 && proposals.length === 0) {
      return <p className="wtg-caption">Không có gì chờ duyệt.</p>;
    }
    return (
      <>
        <div className="wtg-group">
          <p className="wtg-group-title">Quán mới chờ duyệt ({places.length})</p>
          <IonList>
            {places.map((place) => (
              <IonItem key={place.id} button onClick={() => navigate(`/places/${place.id}`)}>
                <IonLabel>
                  <h2>{place.name}</h2>
                  <p className="wtg-caption">{caption(place.userId, place.createdAt)}</p>
                </IonLabel>
              </IonItem>
            ))}
          </IonList>
        </div>
        <div className="wtg-group">
          <p className="wtg-group-title">Đề xuất đang chờ ({proposals.length})</p>
          <IonList>
            {proposals.map((proposal) => (
              <IonItem
                key={proposal.id}
                button
                onClick={() => navigate(`/proposals/${proposal.id}`)}
              >
                <IonLabel>
                  <h2>
                    {PROPOSAL_KIND_LABELS[proposal.kind]} ·{' '}
                    {proposal.placeName ?? '(quán đã bị xoá)'}
                  </h2>
                  <p className="wtg-caption">{caption(proposal.createdBy, proposal.createdAt)}</p>
                </IonLabel>
              </IonItem>
            ))}
          </IonList>
        </div>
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
          <IonTitle>Hàng chờ duyệt</IonTitle>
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
