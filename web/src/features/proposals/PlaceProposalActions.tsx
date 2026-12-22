import { IonButton, useIonAlert, useIonToast } from '@ionic/react';
import { useNavigate } from 'react-router-dom';
import { toUserMessage } from '../../lib/errors';
import { useNoteAlert } from '../../shared/hooks/useNoteAlert';
import type { PlaceWithRelations } from '../places/types';
import { useMyProposals, useSubmitDeleteProposal } from './proposalQueries';
import { getPlaceProposalActions } from './proposalState';

const SUCCESS_TOAST_MS = 2000;

export interface PlaceProposalActionsProps {
  place: PlaceWithRelations;
  /** Kết quả `canEditPlace` cho người đang đăng nhập. */
  canEdit: boolean;
  isOnline: boolean;
}

/**
 * Nhóm "Góp ý cho quán" ở trang chi tiết (P6, P7 PLAN-SELFHOST-2C.md): "Đề xuất sửa" mở trang
 * form chế độ đề xuất, "Đề xuất xoá" hỏi lý do rồi gửi. Đã có đề xuất đang chờ thì nút thành
 * "Xem đề xuất … đang chờ" (hiện cả khi offline); nút gửi chỉ hiện khi online. Không có nút nào
 * để hiện thì không vẽ gì.
 */
export function PlaceProposalActions(props: PlaceProposalActionsProps): React.JSX.Element | null {
  const { place, canEdit, isOnline } = props;
  const navigate = useNavigate();
  const { data: myProposals = [] } = useMyProposals();
  const submitDelete = useSubmitDeleteProposal();
  const presentNoteAlert = useNoteAlert();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();
  const actions = getPlaceProposalActions(place, canEdit, myProposals);

  if (actions.kind === 'hidden') {
    return null;
  }
  const { pendingEditId, pendingDeleteId } = actions;
  const showEdit = pendingEditId !== null || isOnline;
  const showDelete = pendingDeleteId !== null || isOnline;
  if (!showEdit && !showDelete) {
    return null;
  }

  function handleProposeDelete(): void {
    presentNoteAlert({
      header: 'Đề xuất xoá',
      message: `Đề xuất xoá "${place.name}"?`,
      confirmText: 'Gửi',
      onConfirm: (note) =>
        submitDelete.mutate(
          { placeId: place.id, note },
          {
            onSuccess: () =>
              void presentToast({ message: 'Đã gửi đề xuất xoá.', duration: SUCCESS_TOAST_MS }),
            onError: (error) =>
              void presentAlert({
                header: 'Lỗi',
                message: toUserMessage(error),
                buttons: ['Đóng'],
              }),
          },
        ),
    });
  }

  return (
    <div className="wtg-group" style={{ marginTop: 16 }}>
      <p className="wtg-group-title">Góp ý cho quán</p>
      <p className="wtg-caption">Quản lý sẽ xem và duyệt góp ý của bạn.</p>
      {pendingEditId !== null ? (
        <IonButton
          className="wtg-tap-target"
          fill="outline"
          onClick={() => navigate(`/proposals/${pendingEditId}`)}
        >
          Xem đề xuất sửa đang chờ
        </IonButton>
      ) : (
        isOnline && (
          <IonButton
            className="wtg-tap-target"
            fill="outline"
            onClick={() => navigate(`/places/${place.id}/propose`)}
          >
            Đề xuất sửa
          </IonButton>
        )
      )}
      {pendingDeleteId !== null ? (
        <IonButton
          className="wtg-tap-target"
          fill="outline"
          onClick={() => navigate(`/proposals/${pendingDeleteId}`)}
        >
          Xem đề xuất xoá đang chờ
        </IonButton>
      ) : (
        isOnline && (
          <IonButton
            className="wtg-tap-target"
            fill="outline"
            color="danger"
            disabled={submitDelete.isPending}
            onClick={handleProposeDelete}
          >
            Đề xuất xoá
          </IonButton>
        )
      )}
    </div>
  );
}
