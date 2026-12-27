import { IonIcon } from '@ionic/react';
import { cloudOfflineOutline } from 'ionicons/icons';
import { BANNER_TEXT } from './connectionText';
import { useConnection } from './useConnection';

/**
 * Thanh mảnh báo điện thoại mất mạng hoặc máy chủ nghỉ, chỉ xem được dữ liệu đã lưu (P32 PLAN-Y11.md). Tự
 * biết lúc nào phải hiện; bình thường thì không vẽ gì.
 */
export function ConnectionBanner(): React.JSX.Element | null {
  const { status } = useConnection();
  if (status === 'online') {
    return null;
  }
  return (
    <div
      role="status"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 16px',
        background: 'var(--ion-color-light)',
        color: 'var(--ion-color-medium)',
        borderBottom: '1px solid var(--ion-border-color)',
      }}
    >
      <IonIcon icon={cloudOfflineOutline} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span className="wtg-caption">{BANNER_TEXT[status]}</span>
    </div>
  );
}
