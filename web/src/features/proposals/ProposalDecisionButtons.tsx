import { IonButton, useIonAlert, useIonToast } from '@ionic/react';
import { toUserMessage } from '../../lib/errors';
import { useNoteAlert } from '../../shared/hooks/useNoteAlert';
import { useProposalDecision } from './proposalQueries';
import type { ProposalDecision } from './proposalService';
import type { ProposalDetailState } from './proposalState';
import { PROPOSAL_KIND_LABELS, type ProposalSummary } from './types';

const SUCCESS_TOAST_MS = 2000;

/** Câu báo thành công theo từng việc. */
const SUCCESS_MESSAGES: Record<ProposalDecision['kind'], string> = {
  approve: 'Đã duyệt đề xuất.',
  reject: 'Đã từ chối đề xuất.',
  withdraw: 'Đã rút đề xuất.',
};

export interface ProposalDecisionButtonsProps {
  proposal: ProposalSummary;
  state: ProposalDetailState;
  isOnline: boolean;
}

/**
 * Nút xử lý một đề xuất đang chờ (P4 PLAN-SELFHOST-2C.md): Duyệt (có hỏi lại), Từ chối (lý do
 * không bắt buộc), Rút đề xuất (có hỏi lại), theo `state`. Chỉ hiện khi online.
 */
export function ProposalDecisionButtons(
  props: ProposalDecisionButtonsProps,
): React.JSX.Element | null {
  const { proposal, state, isOnline } = props;
  const decide = useProposalDecision();
  const presentNoteAlert = useNoteAlert();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();

  if (!isOnline || (!state.canDecide && !state.canWithdraw)) {
    return null;
  }

  const target = `đề xuất ${PROPOSAL_KIND_LABELS[proposal.kind].toLowerCase()} quán "${
    proposal.placeName ?? ''
  }"`;

  function run(decision: ProposalDecision): void {
    decide.mutate(
      { proposalId: proposal.id, decision },
      {
        onSuccess: () =>
          void presentToast({
            message: SUCCESS_MESSAGES[decision.kind],
            duration: SUCCESS_TOAST_MS,
          }),
        onError: (error) =>
          void presentAlert({ header: 'Lỗi', message: toUserMessage(error), buttons: ['Đóng'] }),
      },
    );
  }

  function handleApprove(): void {
    void presentAlert({
      header: 'Duyệt đề xuất',
      message: `Duyệt ${target}?`,
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        { text: 'Duyệt', handler: () => run({ kind: 'approve' }) },
      ],
    });
  }

  function handleReject(): void {
    presentNoteAlert({
      header: 'Từ chối đề xuất',
      message: `Từ chối ${target}?`,
      confirmText: 'Từ chối',
      destructive: true,
      onConfirm: (note) => run({ kind: 'reject', note }),
    });
  }

  function handleWithdraw(): void {
    void presentAlert({
      header: 'Rút đề xuất',
      message: `Rút ${target}?`,
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        { text: 'Rút', role: 'destructive', handler: () => run({ kind: 'withdraw' }) },
      ],
    });
  }

  const isBusy = decide.isPending;

  return (
    <div className="wtg-group">
      {state.canDecide && (
        <>
          {state.canApprove && (
            <IonButton className="wtg-tap-target" disabled={isBusy} onClick={handleApprove}>
              Duyệt
            </IonButton>
          )}
          <IonButton
            className="wtg-tap-target"
            color="danger"
            fill="outline"
            disabled={isBusy}
            onClick={handleReject}
          >
            Từ chối
          </IonButton>
        </>
      )}
      {state.canWithdraw && (
        <IonButton
          className="wtg-tap-target"
          color="medium"
          fill="outline"
          disabled={isBusy}
          onClick={handleWithdraw}
        >
          Rút đề xuất
        </IonButton>
      )}
    </div>
  );
}
