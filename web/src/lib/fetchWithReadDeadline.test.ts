import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFetchWithReadDeadline, pageFetch } from './fetchWithReadDeadline';

const REST_URL = 'https://may-chu.test/rest/v1/';
const READ_URL = `${REST_URL}places?select=id`;
const DEADLINE_MS = 10_000;
const LONG_AFTER_MS = 120_000;

/** `fetch` giả: trả lời sau `answerAfterMs`, bị huỷ thì ném lý do huỷ như trình duyệt. */
function slowFetch(answerAfterMs: number, response = new Response('[]')) {
  return vi.fn<typeof fetch>(
    (_input, init) =>
      new Promise((resolve, reject) => {
        setTimeout(() => resolve(response), answerAfterMs);
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      }),
  );
}

/** Theo dõi một lời gọi mà không để nó thành lỗi chưa bắt. */
function track(call: Promise<Response>) {
  const outcome: { response?: Response; errorName?: string } = {};
  void call.then(
    (response) => (outcome.response = response),
    (error: { name: string }) => (outcome.errorName = error.name),
  );
  return outcome;
}

describe('createFetchWithReadDeadline', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each(['GET', 'HEAD', undefined])('T1. %s treo thì huỷ ở 10 giây', async (method) => {
    const read = createFetchWithReadDeadline(slowFetch(LONG_AFTER_MS), REST_URL, DEADLINE_MS);
    const outcome = track(read(READ_URL, { method }));
    await vi.advanceTimersByTimeAsync(DEADLINE_MS - 1);
    expect(outcome).toEqual({});
    await vi.advanceTimersByTimeAsync(1);
    expect(outcome.errorName).toBe('AbortError');
  });

  it('T1. có câu trả lời ở giây 9 thì không cắt lúc đang nhận dữ liệu', async () => {
    const body = new ReadableStream({
      start(controller) {
        setTimeout(() => {
          controller.enqueue(new TextEncoder().encode('[1]'));
          controller.close();
        }, 30_000);
      },
    });
    const fetchImpl = slowFetch(9_000, new Response(body));
    const read = createFetchWithReadDeadline(fetchImpl, REST_URL, DEADLINE_MS);
    const outcome = track(read(READ_URL));
    await vi.advanceTimersByTimeAsync(9_000);
    const text = outcome.response?.text();
    await vi.advanceTimersByTimeAsync(30_000);
    await expect(text).resolves.toBe('[1]');
    expect(fetchImpl.mock.calls[0]?.[1]?.signal?.aborted).toBe(false);
  });

  it.each([
    ['POST', READ_URL, { method: 'POST' }],
    ['PATCH', READ_URL, { method: 'PATCH' }],
    ['DELETE', READ_URL, { method: 'DELETE' }],
    ['ảnh', 'https://may-chu.test/storage/v1/object/a.jpg', {}],
    ['đăng nhập', 'https://may-chu.test/auth/v1/user', {}],
    ['lời gọi có signal riêng', READ_URL, { signal: new AbortController().signal }],
  ])('T2. %s: không bao giờ huỷ', async (_name, url, init) => {
    const fetchImpl = slowFetch(LONG_AFTER_MS);
    const outcome = track(createFetchWithReadDeadline(fetchImpl, REST_URL, DEADLINE_MS)(url, init));
    await vi.advanceTimersByTimeAsync(LONG_AFTER_MS - 1);
    expect(outcome).toEqual({});
    await vi.advanceTimersByTimeAsync(1);
    expect(outcome.response).toBeInstanceOf(Response);
    expect(fetchImpl).toHaveBeenCalledWith(url, init);
  });

  it('T3. thay fetch của trang sau khi đã tạo hàm bọc thì hàm mới được gọi', async () => {
    const read = createFetchWithReadDeadline(pageFetch, REST_URL, DEADLINE_MS);
    const replacement = vi.fn<typeof fetch>().mockResolvedValue(new Response('moi'));
    vi.stubGlobal('fetch', replacement);
    const response = await read(READ_URL);
    await expect(response.text()).resolves.toBe('moi');
    expect(replacement).toHaveBeenCalledTimes(1);
  });
});
