import { useCallback, useEffect, useRef, useState } from 'react';
import { LocationError } from '../../lib/errors';
import { getCurrentPosition, type CurrentPosition } from './geolocation';

/** Vị trí cũ hơn mức này thì lấy lại khi người dùng quay lại app (P15 PLAN-Y2.md). */
const STALE_AFTER_MS = 5 * 60_000;

/**
 * Quá mức này mà thiết bị chưa trả lời thì chuyển sang lỗi hết giờ để app không đứng chờ (P14).
 * Cần đếm riêng vì trình duyệt không tính giờ khi hộp hỏi quyền còn mở. Câu trả lời tới muộn vẫn
 * được dùng.
 */
const MAX_WAIT_MS = 10_000;

export type CurrentPositionStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseCurrentPositionResult {
  /** Vị trí lấy được gần nhất; giữ nguyên trong lúc lấy lại và khi lần lấy lại bị lỗi. */
  position: CurrentPosition | null;
  error: LocationError | null;
  status: CurrentPositionStatus;
  /**
   * Lấy lại ngay. Trả vị trí khi lần này lấy được, lỗi khi không; `null` khi lần này lỗi nhưng đã có
   * lần gọi mới hơn.
   */
  refresh: () => Promise<CurrentPosition | LocationError | null>;
  /** Lấy lại nếu chưa lấy lần nào hoặc lần gần nhất đã quá 5 phút. */
  refreshIfStale: () => void;
}

/**
 * Vị trí của thiết bị cho cả app, loại nhanh (`coarse`). Chỉ `PlaceScopeProvider` dùng; các trang
 * đọc qua `usePlaceScope()` để cả app chung một vị trí.
 *
 * @param enabled - `true` thì tự lấy vị trí; `false` thì chỉ lấy khi gọi `refresh()`.
 */
export function useCurrentPosition(enabled: boolean): UseCurrentPositionResult {
  const [position, setPosition] = useState<CurrentPosition | null>(null);
  const [error, setError] = useState<LocationError | null>(null);
  const [status, setStatus] = useState<CurrentPositionStatus>('idle');
  // Đánh dấu lần gọi mới nhất để bỏ qua kết quả của lần gọi cũ hơn.
  const latestRequestId = useRef(0);
  const lastRequestedAt = useRef<number | null>(null);

  const refresh = useCallback(async (): Promise<CurrentPosition | LocationError | null> => {
    const requestId = ++latestRequestId.current;
    lastRequestedAt.current = Date.now();
    setStatus('loading');
    setError(null);
    const watchdog = window.setTimeout(() => {
      if (latestRequestId.current === requestId) {
        setError(new LocationError('timeout'));
        setStatus('error');
      }
    }, MAX_WAIT_MS);
    try {
      const result = await getCurrentPosition('coarse');
      if (latestRequestId.current === requestId) {
        setPosition(result);
        setError(null);
        setStatus('success');
      }
      return result;
    } catch (rejected) {
      if (latestRequestId.current !== requestId) {
        return null;
      }
      const locationError =
        rejected instanceof LocationError ? rejected : new LocationError('unavailable', rejected);
      setError(locationError);
      setStatus('error');
      return locationError;
    } finally {
      window.clearTimeout(watchdog);
    }
  }, []);

  const refreshIfStale = useCallback((): void => {
    const requestedAt = lastRequestedAt.current;
    if (requestedAt === null || Date.now() - requestedAt > STALE_AFTER_MS) {
      void refresh();
    }
  }, [refresh]);

  useEffect(() => {
    if (enabled) {
      refreshIfStale();
    }
  }, [enabled, refreshIfStale]);

  return { position, error, status, refresh, refreshIfStale };
}
