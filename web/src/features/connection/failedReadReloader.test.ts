import { QueryObserver, type QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../app/queryClient';
import { ApiError, ServerUnreachableError } from '../../lib/errors';
import { createFailedReadReloader } from './failedReadReloader';

const GAP_MS = 30_000;

let client: QueryClient;
let stopObservers: (() => void)[];

/** Mở một truy vấn như trang đang dùng nó, chờ lần tải đầu xong. */
async function openQuery(name: string, queryFn: () => Promise<unknown>): Promise<void> {
  const observer = new QueryObserver(client, { queryKey: [name], queryFn });
  stopObservers.push(observer.subscribe(() => undefined));
  await vi.advanceTimersByTimeAsync(0);
}

function failing(error: Error = new ServerUnreachableError()) {
  return vi.fn(() => Promise.reject(error));
}

function setVisibility(state: DocumentVisibilityState): void {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
}

describe('createFailedReadReloader', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    client = createQueryClient();
    stopObservers = [];
  });
  afterEach(() => {
    stopObservers.forEach((stop) => stop());
    client.clear();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('C5. lần đầu tải lại ngay, vẫn lỗi thì đúng 30 giây sau mới tải tiếp', async () => {
    const queryFn = failing();
    await openQuery('places', queryFn);
    const reloader = createFailedReadReloader(client);

    reloader.reload();
    await vi.advanceTimersByTimeAsync(0);
    expect(queryFn).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(10_000);
    reloader.reload();
    reloader.reload();
    await vi.advanceTimersByTimeAsync(GAP_MS - 10_000 - 1);
    expect(queryFn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(queryFn).toHaveBeenCalledTimes(3);
  });

  it('C5. hai truy vấn lỗi lệch giờ: truy vấn sau vẫn được tải ngay', async () => {
    const first = failing();
    const second = failing();
    const reloader = createFailedReadReloader(client);
    await openQuery('places', first);
    reloader.reload();
    await vi.advanceTimersByTimeAsync(2_000);
    await openQuery('tags', second);

    reloader.reload();
    await vi.advanceTimersByTimeAsync(0);
    expect(first).toHaveBeenCalledTimes(2);
    expect(second).toHaveBeenCalledTimes(2);

    // Mỗi truy vấn có hạn riêng.
    await vi.advanceTimersByTimeAsync(GAP_MS - 2_000);
    expect(first).toHaveBeenCalledTimes(3);
    expect(second).toHaveBeenCalledTimes(2);
  });

  it('C5. đang có dữ liệu cũ mà lần tải gần nhất lỗi: vẫn tải lại', async () => {
    const queryFn = vi.fn<() => Promise<unknown>>().mockResolvedValueOnce(['cũ']);
    queryFn.mockRejectedValueOnce(new ServerUnreachableError()).mockResolvedValue(['mới']);
    await openQuery('places', queryFn);
    await client.refetchQueries({ queryKey: ['places'] });
    expect(client.getQueryData(['places'])).toEqual(['cũ']);

    createFailedReadReloader(client).reload();
    await vi.advanceTimersByTimeAsync(0);
    expect(client.getQueryData(['places'])).toEqual(['mới']);
  });

  it('C5. không tải: đang tốt, đang tải, lỗi khác, không trang nào dùng', async () => {
    const good = vi.fn(() => Promise.resolve(1));
    const loading = vi.fn(() => new Promise(() => undefined));
    const denied = failing(new ApiError(403, '42501'));
    const unused = failing();
    await openQuery('good', good);
    await openQuery('loading', loading);
    await openQuery('denied', denied);
    await openQuery('unused', unused);
    stopObservers.pop()?.();

    createFailedReadReloader(client).reload();
    await vi.advanceTimersByTimeAsync(2 * GAP_MS);
    [good, loading, denied, unused].forEach((queryFn) => expect(queryFn).toHaveBeenCalledTimes(1));
  });

  it('C5. app ẩn thì không tải; hẹn giờ tới lúc app ẩn cũng không tải', async () => {
    const queryFn = failing();
    await openQuery('places', queryFn);
    const reloader = createFailedReadReloader(client);
    setVisibility('hidden');
    reloader.reload();
    await vi.advanceTimersByTimeAsync(0);
    expect(queryFn).toHaveBeenCalledTimes(1);

    setVisibility('visible');
    reloader.reload();
    await vi.advanceTimersByTimeAsync(0);
    reloader.reload();
    setVisibility('hidden');
    await vi.advanceTimersByTimeAsync(2 * GAP_MS);
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it('C5. cancel() thì hẹn giờ không chạy', async () => {
    const queryFn = failing();
    await openQuery('places', queryFn);
    const reloader = createFailedReadReloader(client);
    reloader.reload();
    await vi.advanceTimersByTimeAsync(0);
    reloader.reload();
    reloader.cancel();
    await vi.advanceTimersByTimeAsync(2 * GAP_MS);
    expect(queryFn).toHaveBeenCalledTimes(2);
  });
});
