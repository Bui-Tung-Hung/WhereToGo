import { alertCircleOutline, cloudOfflineOutline } from 'ionicons/icons';
import { ServerUnreachableError, toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { UNSAVED_PLACE_TEXT, UNSAVED_PLACE_TITLE } from '../connection/connectionText';
import { useConnection } from '../connection/useConnection';

export interface SinglePlaceLoadStateProps {
  /** Lỗi của lần tải gần nhất; `null` khi đang tải. */
  error: unknown;
  /** Tải lại quán này. */
  onRetry: () => void;
}

/**
 * Hiện thay cho một quán chưa có trên máy này: mất mạng, máy chủ nghỉ, đang tải, hoặc tải lỗi (P51
 * PLAN-Y11.md). Mất mạng và máy chủ nghỉ thì báo ngay, không chờ lần tải đang dở. "Thử lại" lúc máy chủ
 * nghỉ là kiểm lại máy chủ; chạy rồi thì app tự tải lại mọi thứ.
 */
export function SinglePlaceLoadState({
  error,
  onRetry,
}: SinglePlaceLoadStateProps): React.JSX.Element {
  const { status, recheck } = useConnection();
  const isLoading = error === null;

  if (status !== 'online' && (isLoading || error instanceof ServerUnreachableError)) {
    return (
      <EmptyState
        icon={cloudOfflineOutline}
        title={UNSAVED_PLACE_TITLE}
        message={UNSAVED_PLACE_TEXT[status]}
        action={
          status === 'server_down' ? { label: 'Thử lại', onClick: () => void recheck() } : undefined
        }
      />
    );
  }
  if (isLoading) {
    return <p className="wtg-caption">Đang tải…</p>;
  }
  return (
    <EmptyState
      icon={alertCircleOutline}
      title="Không tải được địa điểm"
      message={toUserMessage(error)}
      action={{ label: 'Thử lại', onClick: onRetry }}
    />
  );
}
