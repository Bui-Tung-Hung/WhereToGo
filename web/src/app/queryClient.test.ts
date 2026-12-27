import { dehydrate, hydrate, type QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, AuthRequiredError, ServerUnreachableError } from '../lib/errors';
import { createQueryClient, shouldKeepQuery } from './queryClient';

const KEY = ['places'];

/** Ghi xuống máy rồi mở lại app: chỉ còn lại phần đã ghi. */
function reopen(client: QueryClient): QueryClient {
  const saved = JSON.stringify(dehydrate(client, { shouldDehydrateQuery: shouldKeepQuery }));
  const next = createQueryClient();
  hydrate(next, JSON.parse(saved));
  return next;
}

/** Tải một lần, bỏ qua lỗi. */
async function load(client: QueryClient, queryFn: () => Promise<unknown>): Promise<void> {
  const loading = client.fetchQuery({ queryKey: KEY, queryFn, retry: false, staleTime: 0 });
  await loading.catch(() => undefined);
}

describe('shouldKeepQuery', () => {
  it('Q1. tải tốt rồi tải lại bị lỗi: mở lại app vẫn còn dữ liệu', async () => {
    const client = createQueryClient();
    await load(client, () => Promise.resolve(['quan-1']));
    await load(client, () => Promise.reject(new ServerUnreachableError()));
    expect(client.getQueryState(KEY)?.status).toBe('error');
    expect(reopen(client).getQueryData(KEY)).toEqual(['quan-1']);
  });

  it('Q1. lỗi từ đầu, chưa có dữ liệu: không ghi', async () => {
    const client = createQueryClient();
    await load(client, () => Promise.reject(new ServerUnreachableError()));
    expect(reopen(client).getQueryCache().getAll()).toHaveLength(0);
  });
});

describe('thử lại', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  /** Số lần gọi máy chủ khi lần nào cũng gặp `error`. */
  async function countCalls(error: Error): Promise<number> {
    const queryFn = vi.fn().mockRejectedValue(error);
    const client = createQueryClient();
    const { retry } = client.getDefaultOptions().queries ?? {};
    const loading = client.fetchQuery({ queryKey: KEY, queryFn, retry }).catch(() => undefined);
    await vi.runAllTimersAsync();
    await loading;
    return queryFn.mock.calls.length;
  }

  it('Q2. không gọi được máy chủ thì không thử lại', async () => {
    await expect(countCalls(new ServerUnreachableError())).resolves.toBe(1);
  });

  it('Q2. lỗi khác vẫn thử lại 2 lần; hết phiên và lỗi 4xx thì không', async () => {
    await expect(countCalls(new ApiError(500, 'XX000'))).resolves.toBe(3);
    await expect(countCalls(new AuthRequiredError())).resolves.toBe(1);
    await expect(countCalls(new ApiError(404, 'khong_co'))).resolves.toBe(1);
  });
});
