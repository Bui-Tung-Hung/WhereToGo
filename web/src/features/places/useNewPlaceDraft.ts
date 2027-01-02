import { useIonViewDidLeave, useIonViewWillEnter } from '@ionic/react';
import { useRef, useState } from 'react';

/** Một lần thêm quán trong form thêm. */
export interface NewPlaceDraft {
  /** Mã của quán đang thêm, giữ nguyên tới khi bắt đầu lần mới (P26 PLAN-Y11.md). */
  placeId: string;
  /**
   * Báo lần thêm này đã xong (đã lưu, hoặc người dùng bỏ). Trang còn đang hiện thì chờ tới khi trang bị
   * che hẳn mới bắt đầu lần mới; trang đã bị che rồi thì bắt đầu ngay.
   */
  close: () => void;
  /**
   * `false` khi hàm này là của một lần thêm đã xong. Gọi trước khi ghi kết quả phải chờ (vị trí, link)
   * vào form, để kết quả về muộn không lọt vào lần thêm mới.
   */
  isCurrent: () => boolean;
}

/**
 * Quản lý các lần thêm quán trên cùng một trang form (P7–P10 PLAN-VUOT-VE.md).
 *
 * Lúc quay về, Ionic chỉ ẩn trang form và giữ nguyên trạng thái; mở lại ngay thì trang cũ được dùng lại.
 * Lần trước đã xong thì phải tự đưa form về trống. Làm việc đó khi trang đã bị che, vì làm lúc mở lại thì
 * chữ cũ loé lên một khung hình. Rời trang mà chưa gọi `close` (vuốt về) thì giữ nguyên phần đang gõ.
 *
 * @param onRestart - Đưa mọi ô của form về trống; gọi mỗi khi bắt đầu một lần thêm mới.
 */
export function useNewPlaceDraft(onRestart: () => void): NewPlaceDraft {
  const [placeId, setPlaceId] = useState<string>(() => crypto.randomUUID());
  const currentIdRef = useRef(placeId);
  const isClosedRef = useRef(false);
  const isPageHiddenRef = useRef(false);

  function restart(): void {
    isClosedRef.current = false;
    currentIdRef.current = crypto.randomUUID();
    setPlaceId(currentIdRef.current);
    onRestart();
  }

  useIonViewWillEnter(() => {
    isPageHiddenRef.current = false;
  });
  useIonViewDidLeave(() => {
    isPageHiddenRef.current = true;
    if (isClosedRef.current) {
      restart();
    }
  }, [onRestart]);

  function close(): void {
    if (isPageHiddenRef.current) {
      restart();
    } else {
      isClosedRef.current = true;
    }
  }

  return { placeId, close, isCurrent: () => currentIdRef.current === placeId };
}
