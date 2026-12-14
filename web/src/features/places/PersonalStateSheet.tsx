import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonLabel,
  IonModal,
  IonSegment,
  IonSegmentButton,
  IonTextarea,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
  type SegmentCustomEvent,
  type TextareaCustomEvent,
} from '@ionic/react';
import { useState } from 'react';
import { toUserMessage } from '../../lib/errors';
import { StarRatingInput } from '../../shared/components/StarRatingInput';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { useUpdatePersonalState } from './placeQueries';
import { PLACE_STATUS_OPTIONS } from './placeStatusOptions';
import type { PlaceStatus, PlaceWithRelations } from './types';

export interface PersonalStateSheetProps {
  place: PlaceWithRelations;
  isOpen: boolean;
  onDismiss: () => void;
}

/** Ghi chú riêng tối đa 5000 ký tự (giống ràng buộc của `place_user_state.notes`). */
const NOTES_MAX_LENGTH = 5000;
const TOAST_DURATION_MS = 2000;

/**
 * Sheet "Sửa đánh giá" cho người không sửa được quán (P16 PLAN-SELFHOST-2A.md): chỉ sửa phần
 * riêng của mình — trạng thái, sao, ghi chú. Mỗi lần mở lấy lại giá trị đầu từ `place`.
 * Nút "Lưu" bị khoá khi offline hoặc đang lưu (D13).
 */
export function PersonalStateSheet({
  place,
  isOpen,
  onDismiss,
}: PersonalStateSheetProps): React.JSX.Element {
  const [status, setStatus] = useState<PlaceStatus>(place.status);
  const [rating, setRating] = useState<number | null>(place.rating);
  const [notes, setNotes] = useState<string | null>(place.notes);
  const isOnline = useOnlineStatus();
  const updatePersonalState = useUpdatePersonalState();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();

  function loadFromPlace(): void {
    setStatus(place.status);
    setRating(place.rating);
    setNotes(place.notes);
  }

  async function handleSave(): Promise<void> {
    try {
      await updatePersonalState.mutateAsync({
        placeId: place.id,
        input: { status, rating, notes },
      });
      void presentToast({ message: 'Đã lưu', duration: TOAST_DURATION_MS, position: 'top' });
      onDismiss();
    } catch (error) {
      void presentAlert({ header: 'Lỗi', message: toUserMessage(error), buttons: ['Đóng'] });
    }
  }

  return (
    <IonModal
      isOpen={isOpen}
      onWillPresent={loadFromPlace}
      onDidDismiss={onDismiss}
      breakpoints={[0, 0.75]}
      initialBreakpoint={0.75}
    >
      {/* Nút đặt ở đầu sheet: footer của sheet modal nằm dưới phần bị che khi sheet chưa kéo hết. */}
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton className="wtg-tap-target" onClick={onDismiss}>
              Huỷ
            </IonButton>
          </IonButtons>
          <IonTitle>Đánh giá của bạn</IonTitle>
          <IonButtons slot="end">
            <IonButton
              className="wtg-tap-target"
              strong
              disabled={!isOnline || updatePersonalState.isPending}
              onClick={() => void handleSave()}
            >
              Lưu
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="wtg-page ion-padding">
        <div className="wtg-group">
          <p className="wtg-group-title">Trạng thái</p>
          <IonSegment
            value={status}
            onIonChange={(event: SegmentCustomEvent) =>
              setStatus(event.detail.value as PlaceStatus)
            }
          >
            {PLACE_STATUS_OPTIONS.map((option) => (
              <IonSegmentButton key={option.value} value={option.value}>
                <IonLabel>{option.label}</IonLabel>
              </IonSegmentButton>
            ))}
          </IonSegment>
        </div>

        <div className="wtg-group">
          <p className="wtg-group-title">Số sao</p>
          <StarRatingInput value={rating} onChange={setRating} />
        </div>

        <div className="wtg-group">
          <p className="wtg-group-title">Ghi chú</p>
          <IonTextarea
            autoGrow
            maxlength={NOTES_MAX_LENGTH}
            counter
            value={notes ?? ''}
            onIonInput={(event: TextareaCustomEvent) => setNotes(event.detail.value || null)}
          />
        </div>
      </IonContent>
    </IonModal>
  );
}
