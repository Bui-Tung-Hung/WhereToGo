import { useIonToast } from '@ionic/react';
import { logger } from '../../lib/logger';
import { shareText } from '../../shared/share/shareText';
import { placeListShareText, type PlaceToShare } from './placeShareText';

const TOAST_MS = 2500;

/**
 * Hàm gửi một hoặc nhiều quán cho bạn bè (P19, P20 PLAN-Y11.md): mở bảng chia sẻ của máy, không có thì
 * chép tin và báo cho người dùng dán. Người dùng tự đóng bảng chia sẻ thì không báo gì.
 *
 * Nhận các quán đã lọc bằng `sharedPlaces`, không rỗng; phải gọi ngay trong cú chạm.
 */
export function useSharePlaces(): (places: readonly PlaceToShare[]) => Promise<void> {
  const [presentToast] = useIonToast();

  return async function sharePlaces(places): Promise<void> {
    try {
      const outcome = await shareText(placeListShareText(places));
      if (outcome === 'copied') {
        void presentToast({
          message: 'Đã chép. Dán vào tin nhắn để gửi.',
          duration: TOAST_MS,
        });
      }
    } catch (error) {
      logger.warn('share_failed', { name: error instanceof Error ? error.name : 'unknown' });
      void presentToast({
        message: 'Không gửi được, hãy thử lại.',
        duration: TOAST_MS,
        color: 'danger',
      });
    }
  };
}
