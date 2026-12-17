import { IonButton, useIonAlert, useIonToast } from '@ionic/react';
import { toUserMessage } from '../../lib/errors';
import type { PlaceWithRelations } from '../places/types';
import type { Role } from '../roles/roleRepository';
import { getReviewPanelState } from './reviewPanelState';
import { useReviewAction } from './reviewQueries';
import type { ReviewAction } from './reviewService';

const SUCCESS_TOAST_MS = 1500;
/** Lý do từ chối tối đa 1000 ký tự (khớp ràng buộc `review_note` trong database). */
const MAX_NOTE_LENGTH = 1000;

/** Câu báo thành công của từng việc duyệt. */
const SUCCESS_MESSAGES: Record<ReviewAction['kind'], string> = {
  approve: 'Đã duyệt',
  reject: 'Đã từ chối',
  resubmit: 'Đã gửi duyệt lại',
  undelete: 'Đã khôi phục',
};

export interface PlaceReviewPanelProps {
  place: PlaceWithRelations;
  role: Role;
  currentUserId: string | null;
  isOnline: boolean;
}

/**
 * Khung "Duyệt quán" ở trang chi tiết (P1, P8, P9 PLAN-SELFHOST-2B.md): báo quán đã xoá, đang chờ
 * duyệt hoặc bị từ chối (kèm lý do), và các nút Khôi phục / Duyệt / Từ chối / Gửi duyệt lại theo
 * quyền (`getReviewPanelState`). Quán đã duyệt thì không vẽ gì. Nút chỉ hiện khi online.
 */
export function PlaceReviewPanel(props: PlaceReviewPanelProps): React.JSX.Element | null {
  const { place, role, currentUserId, isOnline } = props;
  const reviewAction = useReviewAction();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();
  const state = getReviewPanelState(place, role, currentUserId);

  if (state.kind === 'none') {
    return null;
  }

  function runAction(action: ReviewAction): void {
    reviewAction.mutate(
      { placeId: place.id, action },
      {
        onSuccess: () =>
          void presentToast({ message: SUCCESS_MESSAGES[action.kind], duration: SUCCESS_TOAST_MS }),
        onError: (error) =>
          void presentAlert({ header: 'Lỗi', message: toUserMessage(error), buttons: ['Đóng'] }),
      },
    );
  }

  function handleApprove(): void {
    void presentAlert({
      header: 'Duyệt quán',
      message: `Duyệt "${place.name}"? Mọi người sẽ thấy quán này.`,
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        { text: 'Duyệt', handler: () => runAction({ kind: 'approve' }) },
      ],
    });
  }

  function handleReject(): void {
    void presentAlert({
      header: 'Từ chối quán',
      message: `Từ chối "${place.name}"?`,
      inputs: [
        {
          name: 'note',
          type: 'textarea',
          placeholder: 'Lý do (không bắt buộc)',
          attributes: { maxlength: MAX_NOTE_LENGTH },
        },
      ],
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        {
          text: 'Từ chối',
          role: 'destructive',
          handler: (data: { note?: string }) => {
            const note = (data.note ?? '').trim();
            runAction({ kind: 'reject', note: note === '' ? null : note });
          },
        },
      ],
    });
  }

  const isBusy = reviewAction.isPending;

  return (
    <div className="wtg-group" style={{ marginTop: 16 }}>
      <p className="wtg-group-title">Duyệt quán</p>

      {state.kind === 'deleted' && (
        <>
          <p className="wtg-caption">Quán này đã bị xoá.</p>
          {state.canUndelete && isOnline && (
            <IonButton
              className="wtg-tap-target"
              disabled={isBusy}
              onClick={() => runAction({ kind: 'undelete' })}
            >
              Khôi phục
            </IonButton>
          )}
        </>
      )}

      {state.kind === 'pending' && state.canDecide && (
        <>
          <p className="wtg-caption">Quán đang chờ duyệt.</p>
          {isOnline && (
            <div style={{ display: 'flex', gap: 8 }}>
              <IonButton
                className="wtg-tap-target"
                color="success"
                disabled={isBusy}
                onClick={handleApprove}
              >
                Duyệt
              </IonButton>
              <IonButton
                className="wtg-tap-target"
                color="danger"
                fill="outline"
                disabled={isBusy}
                onClick={handleReject}
              >
                Từ chối
              </IonButton>
            </div>
          )}
        </>
      )}

      {state.kind === 'pending' && !state.canDecide && (
        <p className="wtg-caption">Quán đang chờ quản lý duyệt.</p>
      )}

      {state.kind === 'rejected' && (
        <>
          <p className="wtg-caption" style={{ whiteSpace: 'pre-line' }}>
            {state.note ? `Lý do từ chối: ${state.note}` : 'Quán bị từ chối, không có lý do.'}
          </p>
          {state.canResubmit && isOnline && (
            <IonButton
              className="wtg-tap-target"
              disabled={isBusy}
              onClick={() => runAction({ kind: 'resubmit' })}
            >
              Gửi duyệt lại
            </IonButton>
          )}
        </>
      )}
    </div>
  );
}
