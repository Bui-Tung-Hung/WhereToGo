import { IonButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/react';
import type { ReactNode } from 'react';
import { ConnectionBanner } from '../connection/ConnectionBanner';

export interface PlaceFormMessagePageProps {
  /** Tiêu đề trang, theo chế độ của form ("Sửa địa điểm", "Đề xuất sửa"). */
  title: string;
  /** Gọi khi bấm "Huỷ". */
  onCancel: () => void;
  /** Nội dung báo (đang tải, lỗi, không được sửa…). */
  children: ReactNode;
}

/**
 * Trang báo dùng chung của form địa điểm (P16 PLAN-SELFHOST-2C.md): thay form khi đang tải, tải
 * lỗi, hoặc người dùng không được sửa / đề xuất. Thanh trên có nút "Huỷ" và tiêu đề; mất mạng hoặc
 * máy chủ nghỉ thì có dòng báo ở đầu trang (P51 PLAN-Y11.md).
 *
 * Không tự vẽ `IonPage`: phải đặt bên trong `IonPage` của `PlaceFormPage`. Mỗi route chỉ được có
 * một `IonPage`; đổi sang `IonPage` khác thì Ionic không cho trang mới hiện lên, màn hình đen
 * (P23 PLAN-SELFHOST-2C.md).
 */
export function PlaceFormMessagePage({
  title,
  onCancel,
  children,
}: PlaceFormMessagePageProps): React.JSX.Element {
  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton className="wtg-tap-target" onClick={onCancel}>
              Huỷ
            </IonButton>
          </IonButtons>
          <IonTitle>{title}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <ConnectionBanner />
        <div className="ion-padding">{children}</div>
      </IonContent>
    </>
  );
}
