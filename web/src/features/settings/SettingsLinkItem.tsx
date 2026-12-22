import { IonBadge, IonIcon, IonItem, IonLabel } from '@ionic/react';
import { chevronForwardOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';

export interface SettingsLinkItemProps {
  label: string;
  /** Đường dẫn mở khi bấm. */
  to: string;
  /** Số hiện bên phải (ví dụ số mục chờ duyệt); chỉ hiện khi lớn hơn 0. */
  badgeCount?: number;
}

/** Một dòng mở trang khác ở Cài đặt (P2 PLAN-SELFHOST-2C.md), có số đếm khi cần. */
export function SettingsLinkItem({
  label,
  to,
  badgeCount,
}: SettingsLinkItemProps): React.JSX.Element {
  const navigate = useNavigate();
  return (
    <IonItem
      lines="none"
      button
      detail={false}
      className="wtg-tap-target"
      onClick={() => navigate(to)}
    >
      <IonLabel>{label}</IonLabel>
      {badgeCount !== undefined && badgeCount > 0 && (
        <IonBadge slot="end" color="warning">
          {badgeCount}
        </IonBadge>
      )}
      <IonIcon icon={chevronForwardOutline} slot="end" aria-hidden="true" />
    </IonItem>
  );
}
