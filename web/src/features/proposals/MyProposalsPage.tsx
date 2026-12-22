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
import { useMyProposals } from './proposalQueries';
import { ProposalStatusBadge } from './ProposalStatusBadge';
import { PROPOSAL_KIND_LABELS } from './types';

/**
 * "Đề xuất của tôi" (P8 PLAN-SELFHOST-2C.md): mọi đề xuất của mình, mới nhất trước, kèm trạng
 * thái, lúc gửi và lý do từ chối. Bấm một dòng để mở trang đề xuất. Kéo xuống để tải lại.
 */
export function MyProposalsPage(): React.JSX.Element {
  const navigate = useNavigate();
  const proposalsQuery = useMyProposals();

  async function handleRefresh(event: RefresherCustomEvent): Promise<void> {
    await proposalsQuery.refetch();
    event.detail.complete();
  }

  function renderContent(): React.JSX.Element {
    if (proposalsQuery.isError && !proposalsQuery.data) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được đề xuất"
          message={toUserMessage(proposalsQuery.error)}
        />
      );
    }
    if (!proposalsQuery.data) {
      return <p className="wtg-caption">Đang tải…</p>;
    }
    if (proposalsQuery.data.length === 0) {
      return <p className="wtg-caption">Bạn chưa gửi đề xuất nào.</p>;
    }
    return (
      <IonList>
        {proposalsQuery.data.map((proposal) => (
          <IonItem key={proposal.id} button onClick={() => navigate(`/proposals/${proposal.id}`)}>
            <IonLabel className="ion-text-wrap">
              <h2>
                {PROPOSAL_KIND_LABELS[proposal.kind]} · {proposal.placeName ?? '(quán đã bị xoá)'}
              </h2>
              <p className="wtg-caption">Gửi lúc {formatDateTime(proposal.createdAt)}</p>
              {proposal.decisionNote && (
                <p className="wtg-caption">Lý do từ chối: {proposal.decisionNote}</p>
              )}
            </IonLabel>
            <ProposalStatusBadge status={proposal.status} />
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
          <IonTitle>Đề xuất của tôi</IonTitle>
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
