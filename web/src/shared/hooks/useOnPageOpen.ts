import { useIonRouter, useIonViewWillEnter } from '@ionic/react';
import { useState } from 'react';

/**
 * Gọi `onOpen` mỗi lần người dùng mở trang, ngay khi trang bắt đầu hiện. Bấm ‹ thì Ionic chỉ ẩn trang và
 * giữ nguyên trạng thái, nên lần mở sau phải tự đưa về ban đầu. Quay lại từ trang mở sau nó (trang chi
 * tiết) thì không tính, dù bấm ‹ hay vuốt mép trái. Dùng trong component nằm bên trong một `IonPage`.
 *
 * Phải so đường dẫn: lúc bắt đầu vuốt về, Ionic đã báo trang này sắp hiện trong khi `routeInfo` còn là
 * của trang đang rời, nên chỉ nhìn `routeAction` thì nhầm là mở trang (P37 PLAN-Y4.md).
 */
export function useOnPageOpen(onOpen: () => void): void {
  const { pathname, routeAction } = useIonRouter().routeInfo;
  // Trang chỉ được dựng khi đang ở đúng đường dẫn của nó.
  const [pagePathname] = useState(pathname);
  useIonViewWillEnter(() => {
    if (routeAction === 'push' && pathname === pagePathname) {
      onOpen();
    }
  }, [routeAction, pathname, pagePathname, onOpen]);
}
