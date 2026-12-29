import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ServerUnreachableError } from '../../lib/errors';
import type { ConnectionStatus } from './checkConnection';
import { ConnectionContext } from './connectionContext';
import { createFailedReadReloader } from './failedReadReloader';

/** Đang không bình thường thì cứ chừng này kiểm lại một lần (P30 PLAN-Y11.md). */
const RECHECK_INTERVAL_MS = 30_000;

export interface ConnectionProviderProps {
  /** Kiểm tình trạng một lần, thường là `checkConnection`; không được ném lỗi. */
  check: () => Promise<ConnectionStatus>;
  children: ReactNode;
}

/**
 * Giữ tình trạng kết nối cho cả app (P28–P31 PLAN-Y11.md). Kiểm khi mở app, khi quay lại app, khi điện
 * thoại có mạng lại hoặc mất mạng, khi một lần tải hay lưu không gọi được máy chủ, và mỗi 30 giây trong
 * lúc không bình thường mà app đang hiện. Nhiều nơi cùng yêu cầu thì chỉ kiểm một lần. Vừa trở lại bình
 * thường thì tải lại mọi dữ liệu; đang bình thường mà kiểm vẫn bình thường thì chỉ tải lại phần bị lỗi, mỗi
 * phần cách nhau ít nhất 30 giây (P50).
 */
export function ConnectionProvider({
  check,
  children,
}: ConnectionProviderProps): React.JSX.Element {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ConnectionStatus>(() =>
    navigator.onLine ? 'online' : 'offline',
  );
  const lastStatusRef = useRef(status);
  const runningCheckRef = useRef<Promise<ConnectionStatus> | null>(null);
  const reloader = useMemo(() => createFailedReadReloader(queryClient), [queryClient]);

  const recheck = useCallback((): Promise<ConnectionStatus> => {
    async function runCheck(): Promise<ConnectionStatus> {
      const nextStatus = await check().finally(() => {
        runningCheckRef.current = null;
      });
      const hasRecovered = lastStatusRef.current !== 'online' && nextStatus === 'online';
      lastStatusRef.current = nextStatus;
      setStatus(nextStatus);
      if (hasRecovered) {
        void queryClient.invalidateQueries();
      } else if (nextStatus === 'online') {
        reloader.reload();
      } else {
        reloader.cancel();
      }
      return nextStatus;
    }
    runningCheckRef.current ??= runCheck();
    return runningCheckRef.current;
  }, [check, queryClient, reloader]);

  useEffect(() => {
    function recheckWhenVisible(): void {
      if (document.visibilityState === 'visible') {
        void recheck();
      }
    }
    function recheckOnError(error: unknown): void {
      if (error instanceof ServerUnreachableError) {
        void recheck();
      }
    }
    void recheck();

    const requestCheck = (): void => void recheck();
    window.addEventListener('online', requestCheck);
    window.addEventListener('offline', requestCheck);
    document.addEventListener('visibilitychange', recheckWhenVisible);
    const stopWatchingQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') {
        recheckOnError(event.action.error);
      }
    });
    const stopWatchingMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') {
        recheckOnError(event.action.error);
      }
    });
    return () => {
      window.removeEventListener('online', requestCheck);
      window.removeEventListener('offline', requestCheck);
      document.removeEventListener('visibilitychange', recheckWhenVisible);
      stopWatchingQueries();
      stopWatchingMutations();
      reloader.cancel();
    };
  }, [recheck, queryClient, reloader]);

  useEffect(() => {
    if (status === 'online') {
      return;
    }
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void recheck();
      }
    }, RECHECK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [status, recheck]);

  const value = useMemo(() => ({ status, recheck }), [status, recheck]);
  return <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>;
}
