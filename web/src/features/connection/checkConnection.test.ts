import { AuthRetryableFetchError } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkConnection, type ConnectionDeps } from './checkConnection';

const SITE_FILE = '/WhereToGo/favicon.ico?ping';

/** `fetch` không bao giờ trả lời, chỉ dừng khi bị huỷ. */
const hang: typeof fetch = (_input, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
  });
const fail: typeof fetch = () => Promise.reject(new TypeError('Load failed'));
const answer =
  (status: number): typeof fetch =>
  () =>
    Promise.resolve(new Response(null, { status }));

/** Máy chủ và trang web trả lời theo hai hàm riêng; phiên mặc định là chưa đăng nhập. */
function makeDeps(
  server: typeof fetch,
  site: typeof fetch,
  overrides: Partial<ConnectionDeps> = {},
) {
  const fetchImpl = vi.fn<typeof fetch>((input, init) =>
    input === SITE_FILE ? site(input, init) : server(input, init),
  );
  const deps: ConnectionDeps = {
    fetchImpl,
    supabaseUrl: 'https://may-chu.test',
    publishableKey: 'sb_publishable_x',
    siteFileUrl: SITE_FILE,
    isDeviceOnline: () => true,
    loadSession: () => Promise.resolve({ error: null }),
    ...overrides,
  };
  return { deps, fetchImpl };
}

describe('checkConnection', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('C1. điện thoại báo mất mạng: không gọi gì', async () => {
    const { deps, fetchImpl } = makeDeps(answer(200), answer(200), { isDeviceOnline: () => false });
    await expect(checkConnection(deps)).resolves.toBe('offline');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('C1. điện thoại mất mạng ngay trong lúc đang hỏi: mất mạng', async () => {
    const isDeviceOnline = vi.fn().mockReturnValueOnce(true).mockReturnValue(false);
    const { deps } = makeDeps(answer(200), answer(200), { isDeviceOnline });
    await expect(checkConnection(deps)).resolves.toBe('offline');
  });

  it.each([200, 401, 403, 500])('C1. máy chủ trả %i: bình thường', async (status) => {
    const { deps, fetchImpl } = makeDeps(answer(status), fail);
    await expect(checkConnection(deps)).resolves.toBe('online');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://may-chu.test/rest/v1/categories?select=id&limit=1',
      expect.objectContaining({ headers: { apikey: 'sb_publishable_x' } }),
    );
  });

  it.each([
    ['trả 502', answer(502)],
    ['trả 503', answer(503)],
    ['từ chối kết nối', fail],
  ])('C1. máy chủ %s mà trang web tải được: máy chủ nghỉ', async (_name, server) => {
    const { deps, fetchImpl } = makeDeps(server, answer(200));
    await expect(checkConnection(deps)).resolves.toBe('server_down');
    expect(fetchImpl).toHaveBeenLastCalledWith(
      SITE_FILE,
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('C1. máy chủ lỗi mà trang web cũng lỗi: mất mạng', async () => {
    await expect(checkConnection(makeDeps(fail, fail).deps)).resolves.toBe('offline');
  });

  it('C1. máy chủ treo quá 8 giây: máy chủ nghỉ', async () => {
    const onDone = vi.fn();
    void checkConnection(makeDeps(hang, answer(200)).deps).then(onDone);
    await vi.advanceTimersByTimeAsync(7_999);
    expect(onDone).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onDone).toHaveBeenCalledWith('server_down');
  });

  it('C1. cả hai cùng treo: mất mạng sau 13 giây', async () => {
    const onDone = vi.fn();
    void checkConnection(makeDeps(hang, hang).deps).then(onDone);
    await vi.advanceTimersByTimeAsync(12_999);
    expect(onDone).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onDone).toHaveBeenCalledWith('offline');
  });

  it('C1. máy chủ tốt mà chưa xin lại được phiên: máy chủ nghỉ', async () => {
    const { deps } = makeDeps(answer(401), answer(200), {
      loadSession: () => Promise.resolve({ error: new AuthRetryableFetchError('loi', 0) }),
    });
    await expect(checkConnection(deps)).resolves.toBe('server_down');
  });

  it('C1. phiên treo: hai bước dùng chung một hạn 8 giây', async () => {
    const slowServer: typeof fetch = () =>
      new Promise((resolve) => {
        setTimeout(() => resolve(new Response(null, { status: 401 })), 5_000);
      });
    const { deps } = makeDeps(slowServer, answer(200), {
      loadSession: () => new Promise(() => {}),
    });
    const onDone = vi.fn();
    void checkConnection(deps).then(onDone);
    await vi.advanceTimersByTimeAsync(7_999);
    expect(onDone).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onDone).toHaveBeenCalledWith('server_down');
  });
});
