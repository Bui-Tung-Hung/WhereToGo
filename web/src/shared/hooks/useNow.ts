import { useCallback, useEffect, useState } from 'react';

const MINUTE_MS = 60_000;

export interface Clock {
  now: Date;
  /** Lấy lại giờ ngay, dùng khi vừa bật để không thấy giờ của lần bật trước. */
  refresh: () => void;
}

/**
 * Giờ hiện tại, cập nhật mỗi phút và khi mở lại app.
 *
 * @param isRunning - `false` thì đứng yên ở giờ đang có, không chạy đồng hồ.
 */
export function useNow(isRunning: boolean): Clock {
  const [now, setNow] = useState(() => new Date());
  const refresh = useCallback((): void => setNow(new Date()), []);

  useEffect(() => {
    if (!isRunning) {
      return undefined;
    }
    function handleVisibilityChange(): void {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    }
    const timer = window.setInterval(refresh, MINUTE_MS);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isRunning, refresh]);

  return { now, refresh };
}
