import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useRef } from 'react';
import type { PlaceWithRelations } from '../places/types';
import { LikedPlaceList } from './LikedPlaceList';

export interface LikedPlacesSheetProps {
  isOpen: boolean;
  places: readonly PlaceWithRelations[];
  /** Gọi khi bảng đã đóng hẳn. */
  onDidDismiss: () => void;
  /** Bấm vào một quán; chỉ gọi khi bảng này đã đóng xong, để hai bảng không chồng lên nhau. */
  onOpenInfo: (placeId: string) => void;
}

/**
 * Bảng trượt lên "Đã thích N quán" của trang Vuốt (P10 PLAN-Y11.md). Đang mở mà không còn quán nào, ví dụ
 * lượt thích duy nhất không lưu được, thì tự đóng (P52).
 */
export function LikedPlacesSheet({
  isOpen,
  places,
  onDidDismiss,
  onOpenInfo,
}: LikedPlacesSheetProps): React.JSX.Element {
  const modalRef = useRef<HTMLIonModalElement>(null);

  async function handleOpenInfo(placeId: string): Promise<void> {
    await modalRef.current?.dismiss();
    onOpenInfo(placeId);
  }

  return (
    <IonModal
      ref={modalRef}
      className="wtg-theme-swipe wtg-liked-sheet"
      isOpen={isOpen && places.length > 0}
      onDidDismiss={onDidDismiss}
      breakpoints={[0, 0.6, 1]}
      initialBreakpoint={0.6}
      handle
    >
      <IonHeader>
        <IonToolbar>
          <IonTitle>Đã thích {places.length} quán</IonTitle>
          <IonButtons slot="end">
            <IonButton className="wtg-tap-target" onClick={() => void modalRef.current?.dismiss()}>
              Xong
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <LikedPlaceList places={places} onOpenInfo={(placeId) => void handleOpenInfo(placeId)} />
      </IonContent>
    </IonModal>
  );
}
