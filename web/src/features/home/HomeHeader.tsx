import { IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/react';
import { AvatarButton } from '../auth/AvatarButton';
import { OfflineIndicator } from '../connection/OfflineIndicator';
import { PersonalViewChip } from '../personal-view/PersonalViewChip';
import { LocationBar } from '../place-scope/LocationBar';

/**
 * Header trang chủ (U2): chữ "WhereToGo" căn trái; bên phải là báo offline, nút lọc "Cá nhân"
 * (P6 PLAN-Y7.md), avatar; dưới là thanh khu vực (P3 PLAN-Y2.md).
 */
export function HomeHeader(): React.JSX.Element {
  return (
    <IonHeader className="ion-no-border">
      <IonToolbar>
        <IonTitle className="wtg-home-title">WhereToGo</IonTitle>
        <IonButtons slot="end" className="wtg-home-header-end">
          <OfflineIndicator />
          <PersonalViewChip />
          <AvatarButton />
        </IonButtons>
      </IonToolbar>
      <LocationBar />
    </IonHeader>
  );
}
