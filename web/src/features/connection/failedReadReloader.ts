import type { Query, QueryClient } from '@tanstack/react-query';
import { ServerUnreachableError } from '../../lib/errors';

/** Mỗi truy vấn được tự tải lại nhiều nhất một lần trong chừng này. */
const MIN_GAP_MS = 30_000;

export interface FailedReadReloader {
  /** Tải lại các phần đang lỗi đã tới lượt, và hẹn giờ cho phần chưa tới lượt. */
  reload: () => void;
  /** Bỏ hẹn giờ đang chờ. */
  cancel: () => void;
}

/**
 * Tự tải lại phần dữ liệu bị lỗi trong lúc máy chủ vẫn chạy (P50 PLAN-Y11.md), ví dụ một lần tải quá hạn
 * vì mạng yếu. Chỉ lo các truy vấn đang có trang dùng và lần tải gần nhất không gọi được máy chủ: lần đầu
 * tải ngay, vẫn lỗi thì cách ít nhất 30 giây mới tải tiếp, để không lặp dồn dập. App ẩn thì không tải.
 */
export function createFailedReadReloader(queryClient: QueryClient): FailedReadReloader {
  const lastReloadAt = new WeakMap<Query, number>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancel(): void {
    clearTimeout(timer);
  }

  function reload(): void {
    cancel();
    if (document.visibilityState !== 'visible') {
      return;
    }
    const failedQueries = queryClient.getQueryCache().findAll({
      type: 'active',
      fetchStatus: 'idle',
      predicate: (query) => query.state.error instanceof ServerUnreachableError,
    });
    const now = Date.now();
    const dueQueries = new Set<Query>();
    let nextWaitMs = Infinity;
    for (const query of failedQueries) {
      const waitMs = (lastReloadAt.get(query) ?? -Infinity) + MIN_GAP_MS - now;
      if (waitMs > 0) {
        nextWaitMs = Math.min(nextWaitMs, waitMs);
      } else {
        lastReloadAt.set(query, now);
        dueQueries.add(query);
      }
    }
    if (dueQueries.size > 0) {
      void queryClient.refetchQueries(
        { predicate: (query) => dueQueries.has(query) },
        { cancelRefetch: false },
      );
    }
    if (nextWaitMs < Infinity) {
      timer = setTimeout(reload, nextWaitMs);
    }
  }

  return { reload, cancel };
}
