import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useQuery } from '@tanstack/react-query';
import { alertCircleOutline } from 'ionicons/icons';
import { useNavigate, useParams } from 'react-router-dom';
import { toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { formatDateTime } from '../../shared/time/dateTime';
import { useAuth } from '../auth/useAuth';
import { useCategories } from '../categories/categoryQueries';
import { buildDiffNames, diffPlacePayloads } from '../place-diff/placeDiff';
import { PlaceDiffView } from '../place-diff/PlaceDiffView';
import { placeToPayload } from '../places/placePayload';
import { getPlace } from '../places/placeRepository';
import { QUERY_KEYS } from '../places/queryKeys';
import { hasRole } from '../roles/permissions';
import { useMyRole } from '../roles/roleQueries';
import { useTags } from '../tags/tagQueries';
import { getUserLabel } from '../users/userLabels';
import { useUserLabels } from '../users/userQueries';
import { usePlaceVersions } from '../versions/versionQueries';
import { ProposalDecisionButtons } from './ProposalDecisionButtons';
import { useProposal } from './proposalQueries';
import { canApproveNow, getProposalDetailState } from './proposalState';
import { ProposalStatusBadge } from './ProposalStatusBadge';
import type { ProposalDetail } from './types';

function InfoRow({ label, value }: { label: string; value: string }): React.JSX.Element {
  return (
    <IonItem lines="none">
      <IonLabel className="ion-text-wrap">
        <p className="wtg-caption">{label}</p>
        <p style={{ whiteSpace: 'pre-wrap' }}>{value}</p>
      </IonLabel>
    </IonItem>
  );
}

/**
 * Trang một đề xuất (P4 PLAN-SELFHOST-2C.md): thông tin, cảnh báo "đề xuất dựa trên bản cũ"
 * (manager/admin), so sánh nội dung hiện tại với đề xuất (đề xuất sửa đang chờ), và nút Duyệt /
 * Từ chối / Rút. Không tải được nội dung hiện tại thì có nút "Thử lại" và chưa duyệt được (P16
 * PLAN-SELFHOST-2D.md). Người gửi và manager/admin mở được (RLS).
 */
export function ProposalDetailPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { user } = useAuth();
  const { data: role = 'user' } = useMyRole();
  const isManager = hasRole(role, 'manager');
  const proposalQuery = useProposal(id);
  const proposal = proposalQuery.data;
  const placeId = proposal?.placeId ?? '';
  const versionsQuery = usePlaceVersions(placeId, { enabled: isManager && proposal !== undefined });
  const labelsQuery = useUserLabels(isManager && proposal ? [proposal.createdBy] : []);
  const { data: categories = [] } = useCategories();
  const tagsQuery = useTags();
  const currentUserId = user?.id ?? null;
  const state = proposal
    ? getProposalDetailState({
        proposal,
        role,
        currentUserId,
        latestVersionNo: versionsQuery.data?.[0]?.versionNo ?? null,
      })
    : null;
  // Như PlaceFormPage: dùng useQuery trực tiếp để chỉ tải quán khi cần so sánh.
  const placeQuery = useQuery({
    queryKey: QUERY_KEYS.place(placeId),
    queryFn: () => getPlace(placeId),
    enabled: state?.showDiff ?? false,
  });

  function senderLabel(detail: ProposalDetail): string {
    if (detail.createdBy === currentUserId) {
      return 'Bạn';
    }
    return getUserLabel(labelsQuery.data, detail.createdBy);
  }

  function renderInfo(detail: ProposalDetail): React.JSX.Element {
    return (
      <IonList>
        <IonItem
          lines="none"
          button={detail.placeName !== null}
          onClick={
            detail.placeName !== null ? () => navigate(`/places/${detail.placeId}`) : undefined
          }
        >
          <IonLabel>
            <p className="wtg-caption">Quán</p>
            <p>{detail.placeName ?? '(quán đã bị xoá)'}</p>
          </IonLabel>
          <ProposalStatusBadge status={detail.status} />
        </IonItem>
        <InfoRow
          label="Người gửi"
          value={`${senderLabel(detail)} · ${formatDateTime(detail.createdAt)}`}
        />
        {detail.note && <InfoRow label="Ghi chú của người gửi" value={detail.note} />}
        {detail.decidedAt && <InfoRow label="Lúc xử lý" value={formatDateTime(detail.decidedAt)} />}
        {detail.decisionNote && <InfoRow label="Lý do từ chối" value={detail.decisionNote} />}
      </IonList>
    );
  }

  function renderDiff(detail: ProposalDetail): React.JSX.Element | null {
    if (!state?.showDiff || !detail.payload) {
      return null;
    }
    const failedQuery = [placeQuery, tagsQuery].find(
      (query) => query.isError && !query.data && !query.isFetching,
    );
    if (failedQuery) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được nội dung hiện tại"
          message={toUserMessage(failedQuery.error)}
          action={{ label: 'Thử lại', onClick: () => void failedQuery.refetch() }}
        />
      );
    }
    if (!placeQuery.data || !tagsQuery.data) {
      return <p className="wtg-caption">Đang tải nội dung hiện tại…</p>;
    }
    const diff = diffPlacePayloads(
      placeToPayload(placeQuery.data),
      detail.payload,
      buildDiffNames(categories, tagsQuery.data),
    );
    return (
      <>
        <div className="wtg-group">
          <p className="wtg-group-title">So sánh</p>
        </div>
        <PlaceDiffView diff={diff} beforeLabel="Hiện tại" afterLabel="Đề xuất" />
      </>
    );
  }

  function renderContent(): React.JSX.Element {
    if (proposalQuery.isError && !proposal) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được đề xuất"
          message={toUserMessage(proposalQuery.error)}
        />
      );
    }
    if (!proposal || !state) {
      return <p className="wtg-caption">Đang tải…</p>;
    }
    const latestVersionNo = versionsQuery.data?.[0]?.versionNo;
    const isDiffReady = placeQuery.data !== undefined && tagsQuery.data !== undefined;
    return (
      <>
        {renderInfo(proposal)}
        {state.isStale && (
          <IonText color="warning">
            <p>
              Quán đã được sửa sau khi đề xuất này được gửi (đề xuất dựa trên bản{' '}
              {proposal.baseVersionNo}, quán đã có bản {latestVersionNo}). Duyệt sẽ ghi đè các thay
              đổi đó.
            </p>
          </IonText>
        )}
        {state.canDecide && proposal.placeDeleted && (
          <p className="wtg-caption">Quán đã bị xoá: chỉ từ chối được.</p>
        )}
        {proposal.kind === 'delete' && <p>Đề xuất xoá quán này.</p>}
        {renderDiff(proposal)}
        <ProposalDecisionButtons
          proposal={proposal}
          state={{ ...state, canApprove: canApproveNow(state, isDiffReady) }}
          isOnline={isOnline}
        />
      </>
    );
  }

  const title = proposal?.kind === 'delete' ? 'Đề xuất xoá' : 'Đề xuất sửa';

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/settings" text="Quay lại" />
          </IonButtons>
          <IonTitle>{proposal ? title : 'Đề xuất'}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="wtg-page">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
}
