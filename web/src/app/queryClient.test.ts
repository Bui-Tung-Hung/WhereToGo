import { dehydrate, hydrate, type QueryClient } from '@tanstack/react-query';
import {
  persistQueryClientRestore,
  persistQueryClientSave,
} from '@tanstack/react-query-persist-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, AuthRequiredError, ServerUnreachableError } from '../lib/errors';
import { createPersistOptions, createQueryClient, shouldKeepQuery } from './queryClient';

/** Bộ nhớ của máy, thay cho IndexedDB. */
const { device } = vi.hoisted(() => ({ device: new Map<string, string>() }));
vi.mock('idb-keyval', () => ({
  get: (key: string) => Promise.resolve(device.get(key)),
  set: (key: string, value: string) => Promise.resolve(void device.set(key, value)),
  del: (key: string) => Promise.resolve(void device.delete(key)),
}));

const KEY = ['places'];
const DEVICE_KEY = 'wtg-query-cache';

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

describe('mở app bằng phiên bản khác', () => {
  beforeEach(async () => {
    device.clear();
    vi.stubGlobal('__APP_VERSION__', '1.0.0');
    const client = createQueryClient();
    client.setQueryData(KEY, ['quan-1']);
    await persistQueryClientSave({ queryClient: client, ...createPersistOptions() });
    vi.stubGlobal('__APP_VERSION__', '2.0.0');
  });
  afterEach(() => vi.unstubAllGlobals());

  /** Mở app: `QueryClient` mới, khôi phục từ bộ nhớ của máy. */
  async function openApp(): Promise<QueryClient> {
    const client = createQueryClient();
    await persistQueryClientRestore({ queryClient: client, ...createPersistOptions() });
    return client;
  }

  it('SV2. app lên phiên bản mới: vẫn còn quán đã lưu', async () => {
    expect(JSON.parse(device.get(DEVICE_KEY) ?? '')).toMatchObject({ buster: '0.17.0' });
    expect((await openApp()).getQueryData(KEY)).toEqual(['quan-1']);
  });

  it('SV2. dữ liệu mang dấu khác: bỏ, và xoá khỏi máy', async () => {
    const saved = JSON.parse(device.get(DEVICE_KEY) ?? '') as Record<string, unknown>;
    device.set(DEVICE_KEY, JSON.stringify({ ...saved, buster: '0.15.1' }));
    expect((await openApp()).getQueryData(KEY)).toBeUndefined();
    expect(device.has(DEVICE_KEY)).toBe(false);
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
