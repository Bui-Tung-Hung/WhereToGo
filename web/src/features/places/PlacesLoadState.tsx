import { IonSpinner } from '@ionic/react';
import { alertCircleOutline, cloudOfflineOutline } from 'ionicons/icons';
import { toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { NO_SAVED_PLACES_TEXT, NO_SAVED_PLACES_TITLE } from '../connection/connectionText';
import { useConnection } from '../connection/useConnection';
import { usePlaces } from './placeQueries';

/**
 * Hiện thay cho danh sách quán khi máy này chưa có danh sách nào: mất mạng, máy chủ nghỉ, đang tải, hoặc
 * tải lỗi (P33 PLAN-Y11.md). Mất mạng và máy chủ nghỉ thì báo ngay, không chờ lần tải đang dở. "Thử lại" lúc
 * máy chủ nghỉ là kiểm lại máy chủ; chạy rồi thì app tự tải lại mọi thứ.
 */
export function PlacesLoadState(): React.JSX.Element {
  const placesQuery = usePlaces();
  const { status, recheck } = useConnection();

  if (status === 'offline') {
    return (
      <EmptyState
        icon={cloudOfflineOutline}
        title="Đang offline"
        message="Chưa có dữ liệu đã lưu trên máy này."
      />
    );
  }
  if (status === 'server_down') {
    return (
      <EmptyState
        icon={cloudOfflineOutline}
        title={NO_SAVED_PLACES_TITLE}
        message={NO_SAVED_PLACES_TEXT}
        action={{ label: 'Thử lại', onClick: () => void recheck() }}
      />
    );
  }
  if (placesQuery.isPending) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 48 }}>
        <IonSpinner aria-label="Đang tải" />
      </div>
    );
  }
  return (
    <EmptyState
      icon={alertCircleOutline}
      title="Không tải được dữ liệu"
      message={toUserMessage(placesQuery.error)}
      action={{ label: 'Thử lại', onClick: () => void placesQuery.refetch() }}
    />
  );
}
