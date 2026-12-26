import { IonButton, IonContent, IonIcon, IonModal } from '@ionic/react';
import { locationOutline } from 'ionicons/icons';
import './placeScope.css';

export interface LocationIntroProps {
  isOpen: boolean;
  /** Bấm "Bật vị trí": lúc này mới xin quyền. */
  onAccept: () => void;
  /** Bấm "Để sau". */
  onDecline: () => void;
}

/**
 * Màn giải thích vì sao cần vị trí, hiện một lần cho mỗi máy trước khi trình duyệt hỏi quyền (P11
 * PLAN-Y2.md). Chỉ đóng được bằng một trong hai nút.
 */
export function LocationIntro({
  isOpen,
  onAccept,
  onDecline,
}: LocationIntroProps): React.JSX.Element {
  return (
    <IonModal isOpen={isOpen} backdropDismiss={false} aria-labelledby="wtg-location-intro-title">
      <IonContent>
        <div className="wtg-location-intro">
          <IonIcon icon={locationOutline} color="tertiary" aria-hidden="true" />
          <h1 id="wtg-location-intro-title" className="wtg-display">
            Bật vị trí để thấy quán gần bạn
          </h1>
          <p>
            WhereToGo chọn quán theo chỗ bạn đang đứng, nên vị trí ảnh hưởng rất lớn đến những gì
            bạn thấy. Không có vị trí, app sẽ hiện quán cả nước.
          </p>
          <p>
            App không gửi toạ độ của bạn đi đâu. Khi mở bản đồ, dịch vụ bản đồ biết vùng đang hiện
            trên màn hình.
          </p>
          <div className="wtg-location-intro__actions">
            <IonButton expand="block" className="wtg-tap-target" onClick={onAccept}>
              Bật vị trí
            </IonButton>
            <IonButton expand="block" fill="clear" className="wtg-tap-target" onClick={onDecline}>
              Để sau
            </IonButton>
          </div>
        </div>
      </IonContent>
    </IonModal>
  );
}
