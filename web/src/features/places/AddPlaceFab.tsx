import { IonFab, IonFabButton, IonIcon } from '@ionic/react';
import { addOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';

/** Nút ＋ nổi ở góc trang danh sách, mở form thêm quán. Mất mạng thì không hiện vì không lưu được. */
export function AddPlaceFab(): React.JSX.Element | null {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  if (!isOnline) {
    return null;
  }
  return (
    <IonFab vertical="bottom" horizontal="end" slot="fixed">
      <IonFabButton aria-label="Thêm địa điểm" onClick={() => navigate('/places/new')}>
        <IonIcon icon={addOutline} />
      </IonFabButton>
    </IonFab>
  );
}
