import { IonIcon } from '@ionic/react';
import { cloudOfflineOutline } from 'ionicons/icons';
import { useConnection } from './useConnection';

/** Biểu tượng nhỏ báo điện thoại mất mạng (U34); lúc khác, kể cả khi máy chủ nghỉ, không hiện gì. */
export function OfflineIndicator(): React.JSX.Element | null {
  const { status } = useConnection();
  if (status !== 'offline') {
    return null;
  }
  return (
    <IonIcon
      icon={cloudOfflineOutline}
      role="img"
      aria-label="Đang offline"
      style={{ fontSize: 20, color: 'var(--wtg-text-muted)' }}
    />
  );
}
