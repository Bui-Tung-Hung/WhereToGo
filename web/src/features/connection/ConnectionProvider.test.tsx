import { onlineManager, QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../app/queryClient';
import { ApiError, ServerUnreachableError } from '../../lib/errors';
import type { ConnectionStatus } from './checkConnection';
import { ConnectionProvider } from './ConnectionProvider';
import { useConnection } from './useConnection';

const INTERVAL_MS = 30_000;

/** Vẽ provider với hàm kiểm giả, rồi chờ lần kiểm lúc mở app xong. */
async function renderProvider(firstStatus: ConnectionStatus) {
  const check = vi.fn<() => Promise<ConnectionStatus>>().mockResolvedValue(firstStatus);
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const { result } = renderHook(() => useConnection(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <ConnectionProvider check={check}>{children}</ConnectionProvider>
      </QueryClientProvider>
    ),
  });
  await act(() => vi.advanceTimersByTimeAsync(0));
  return { check, client, invalidate, result };
}

/**
 * Vẽ provider cùng một trang đang dùng truy vấn `queryFn`. Dùng `QueryClient` thật của app: mặc định của
 * thư viện tự thử lại 3 lần, nên không có P50 thì test vẫn đạt.
 */
async function renderPage(queryFn: () => Promise<unknown>) {
  const check = vi.fn<() => Promise<ConnectionStatus>>().mockResolvedValue('online');
  const client = createQueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const { result } = renderHook(() => useQuery({ queryKey: ['places'], queryFn }), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>
        <ConnectionProvider check={check}>{children}</ConnectionProvider>
      </QueryClientProvider>
    ),
  });
  await act(() => vi.advanceTimersByTimeAsync(1));
  return { check, invalidate, result };
}

async function wait(ms: number): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

async function setVisibility(state: DocumentVisibilityState): Promise<void> {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  document.dispatchEvent(new Event('visibilitychange'));
  await wait(0);
}

describe('ConnectionProvider', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    // Sự kiện `offline` ở trên còn được thư viện truy vấn nhớ, làm các ca sau bị treo.
    onlineManager.setOnline(true);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('C2. kiểm khi mở app và khi quay lại app', async () => {
    const { check, result } = await renderProvider('online');
    expect(check).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('online');

    await setVisibility('hidden');
    expect(check).toHaveBeenCalledTimes(1);

    check.mockResolvedValue('server_down');
    await setVisibility('visible');
    expect(check).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe('server_down');
  });

  it.each(['online', 'offline'])('C2. kiểm khi điện thoại báo %s', async (eventName) => {
    const { check } = await renderProvider('online');
    window.dispatchEvent(new Event(eventName));
    await wait(0);
    expect(check).toHaveBeenCalledTimes(2);
  });

  it('C2. kiểm khi một lần tải không gọi được máy chủ, lỗi khác thì không', async () => {
    const { check, client } = await renderProvider('online');
    const load = (error: Error): Promise<unknown> =>
      client
        .fetchQuery({ queryKey: ['places'], queryFn: () => Promise.reject(error), retry: false })
        .catch(() => undefined);

    await act(() => load(new ApiError(500, 'XX000')));
    expect(check).toHaveBeenCalledTimes(1);
    await act(() => load(new ServerUnreachableError()));
    expect(check).toHaveBeenCalledTimes(2);
  });

  it('C2. kiểm khi một lần lưu không gọi được máy chủ', async () => {
    const { check, client } = await renderProvider('online');
    const mutation = client.getMutationCache().build(client, {
      mutationFn: () => Promise.reject(new ServerUnreachableError()),
    });
    await act(() => mutation.execute(undefined).catch(() => undefined));
    expect(check).toHaveBeenCalledTimes(2);
  });

  it('C2. đang nghỉ thì 30 giây kiểm một lần; app ẩn hoặc đã bình thường thì thôi', async () => {
    const { check } = await renderProvider('server_down');
    await wait(INTERVAL_MS - 1);
    expect(check).toHaveBeenCalledTimes(1);
    await wait(1);
    expect(check).toHaveBeenCalledTimes(2);
    await wait(INTERVAL_MS);
    expect(check).toHaveBeenCalledTimes(3);

    await setVisibility('hidden');
    await wait(5 * INTERVAL_MS);
    expect(check).toHaveBeenCalledTimes(3);

    check.mockResolvedValue('online');
    await setVisibility('visible');
    expect(check).toHaveBeenCalledTimes(4);
    await wait(5 * INTERVAL_MS);
    expect(check).toHaveBeenCalledTimes(4);
  });

  it('C2. hai nơi cùng yêu cầu thì chỉ kiểm một lần, và cùng nhận kết quả', async () => {
    const { check, result } = await renderProvider('online');
    let finish: (status: ConnectionStatus) => void = () => undefined;
    check.mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const requests = [result.current.recheck(), result.current.recheck()];
    expect(check).toHaveBeenCalledTimes(2);
    await act(async () => {
      finish('server_down');
      await expect(Promise.all(requests)).resolves.toEqual(['server_down', 'server_down']);
    });

    check.mockResolvedValue('online');
    await act(() => result.current.recheck());
    expect(check).toHaveBeenCalledTimes(3);
  });

  it('C3. từ nghỉ về bình thường thì tải lại dữ liệu đúng một lần', async () => {
    const { check, invalidate, result } = await renderProvider('server_down');
    expect(invalidate).not.toHaveBeenCalled();

    check.mockResolvedValue('online');
    await wait(INTERVAL_MS);
    expect(result.current.status).toBe('online');
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith();
  });

  it('C3. đang bình thường mà kiểm vẫn bình thường thì không tải lại', async () => {
    const { check, invalidate, result } = await renderProvider('online');
    await act(() => result.current.recheck());
    await act(() => result.current.recheck());
    expect(check).toHaveBeenCalledTimes(3);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('C6. tải lỗi một lần mà máy chủ vẫn chạy thì tự có dữ liệu', async () => {
    const queryFn = vi.fn<() => Promise<unknown>>().mockResolvedValue(['quan-1']);
    queryFn.mockRejectedValueOnce(new ServerUnreachableError());
    const { invalidate, result } = await renderPage(queryFn);
    await wait(1);
    expect(result.current.data).toEqual(['quan-1']);
    expect(queryFn).toHaveBeenCalledTimes(2);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('C6. đang hẹn giờ tải lại mà máy chủ nghỉ thì thôi, chạy lại thì tải', async () => {
    const queryFn = vi.fn<() => Promise<unknown>>().mockRejectedValue(new ServerUnreachableError());
    const { check, result } = await renderPage(queryFn);
    await wait(1);
    expect(queryFn).toHaveBeenCalledTimes(2);

    check.mockResolvedValue('server_down');
    window.dispatchEvent(new Event('online'));
    await wait(0);
    await wait(2 * INTERVAL_MS);
    expect(queryFn).toHaveBeenCalledTimes(2);

    queryFn.mockResolvedValue(['quan-1']);
    check.mockResolvedValue('online');
    await wait(INTERVAL_MS);
    await wait(1);
    expect(result.current.data).toEqual(['quan-1']);
  });
});
