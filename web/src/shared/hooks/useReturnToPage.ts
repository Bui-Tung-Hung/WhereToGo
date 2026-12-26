import { useIonRouter } from '@ionic/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Trả về hàm rời trang đang mở để tới `path`, sao cho sau đó quay về một lần là ra trang trước nó.
 * Nếu `path` chính là trang ngay trước thì lùi về trang đó, giữ nguyên trạng thái; nếu không thì
 * thay trang đang mở. Dùng trong component của trang sẽ rời.
 *
 * Phải đi qua bộ điều hướng của Ionic vì chỉ nó so `path` với trang ngay trước. Dùng
 * `navigate(path, { replace: true })` của react-router thì trong lịch sử còn hai trang giống nhau,
 * người dùng phải quay về hai lần (P36 PLAN-Y8.md).
 *
 * Hàm thường được gọi sau khi lưu xong, lúc đó người dùng có thể đã vuốt khỏi trang. Khi ấy hàm không
 * làm gì, nếu không thì app tự lùi thêm một trang (P38). Đường dẫn lấy từ react-router vì lúc trang
 * vừa mở, `useIonRouter().routeInfo` có thể còn là của trang trước.
 */
export function useReturnToPage(): (path: string) => void {
  const { push } = useIonRouter();
  const { pathname } = useLocation();
  const [pagePathname] = useState(pathname);
  const isPageOpenRef = useRef(true);

  useEffect(() => {
    isPageOpenRef.current = pathname === pagePathname;
    return () => {
      isPageOpenRef.current = false;
    };
  }, [pathname, pagePathname]);

  return useCallback(
    (path) => {
      if (isPageOpenRef.current) {
        push(path, 'none', 'replace');
      }
    },
    [push],
  );
}
