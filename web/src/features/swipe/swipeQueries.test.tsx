import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCachedPlace } from '../places/placeCache';
import { QUERY_KEYS } from '../places/queryKeys';
import type { PlaceWithRelations } from '../places/types';
import { useRecordSwipe, useUndoSwipe } from './swipeQueries';
import { deleteSwipeEvent, insertSwipeEvent } from './swipeRepository';

vi.mock('./swipeRepository', () => ({ insertSwipeEvent: vi.fn(), deleteSwipeEvent: vi.fn() }));

const VARIABLES = { eventId: 'e1', placeId: 'p1', delta: 1 } as const;

function wrapper({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

/** Một lời gọi mạng chưa xong, test tự cho xong hoặc cho lỗi. */
function createPendingRequest() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

beforeEach(() => vi.clearAllMocks());

describe('swipeQueries khi component đã gỡ trong lúc đang ghi', () => {
  it('V6. ghi lượt vuốt lỗi thì vẫn gọi onFailed', async () => {
    const request = createPendingRequest();
    vi.mocked(insertSwipeEvent).mockReturnValue(request.promise);
    const onFailed = vi.fn();
    const { result, unmount } = renderHook(() => useRecordSwipe(onFailed), { wrapper });

    act(() => result.current.mutate(VARIABLES));
    unmount();
    request.reject(new Error('mất mạng'));

    await vi.waitFor(() => expect(onFailed).toHaveBeenCalledWith('e1'));
  });

  it('V6. hoàn tác xong thì vẫn gọi onUndone', async () => {
    const request = createPendingRequest();
    vi.mocked(deleteSwipeEvent).mockReturnValue(request.promise);
    const onUndone = vi.fn();
    const { result, unmount } = renderHook(() => useUndoSwipe(onUndone), { wrapper });

    act(() => result.current.mutate(VARIABLES));
    unmount();
    request.resolve();

    await vi.waitFor(() => expect(onUndone).toHaveBeenCalledWith('e1'));
  });
});

describe('điểm và số lượt thả tim trong bộ nhớ tạm (M8 PLAN-Y7.md)', () => {
  let client: QueryClient;

  /** Bộ nhớ tạm có đúng một quán `p1` với hai số cho trước. */
  function savePlace(interestScore: number, likeCount: number): void {
    client = new QueryClient();
    client.setQueryData(QUERY_KEYS.places, [
      { id: 'p1', interestScore, likeCount } as PlaceWithRelations,
    ]);
  }

  /** `[điểm, số lượt thả tim]` đang có của quán `p1`. */
  function counts(): (number | undefined)[] {
    const place = getCachedPlace(client, 'p1');
    return [place?.interestScore, place?.likeCount];
  }

  function render<Result>(hook: () => Result) {
    return renderHook(hook, {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    }).result;
  }

  it.each([
    { name: 'thả tim', delta: 1, saved: [3, 2] },
    { name: 'bỏ qua', delta: -1, saved: [1, 1] },
  ] as const)('$name: đổi ngay, ghi lỗi thì về như cũ', async ({ delta, saved }) => {
    savePlace(2, 1);
    const request = createPendingRequest();
    vi.mocked(insertSwipeEvent).mockReturnValue(request.promise);
    const onFailed = vi.fn();
    const result = render(() => useRecordSwipe(onFailed));

    act(() => result.current.mutate({ ...VARIABLES, delta }));
    await vi.waitFor(() => expect(counts()).toEqual(saved));

    request.reject(new Error('mất mạng'));
    await vi.waitFor(() => expect(onFailed).toHaveBeenCalled());
    expect(counts()).toEqual([2, 1]);
  });

  it.each([
    { name: 'thả tim', delta: 1, saved: [1, 0] },
    { name: 'bỏ qua', delta: -1, saved: [3, 1] },
  ] as const)('hoàn tác lượt $name: đổi ngay, lỗi thì về như cũ', async ({ delta, saved }) => {
    savePlace(2, 1);
    const request = createPendingRequest();
    vi.mocked(deleteSwipeEvent).mockReturnValue(request.promise);
    const result = render(() => useUndoSwipe(vi.fn()));

    act(() => result.current.mutate({ ...VARIABLES, delta }));
    await vi.waitFor(() => expect(counts()).toEqual(saved));

    request.reject(new Error('mất mạng'));
    await vi.waitFor(() => expect(counts()).toEqual([2, 1]));
  });

  it('đã gỡ quán rồi mà hoàn tác lượt thả tim cũ bị lỗi thì số lượt vẫn là 0', async () => {
    savePlace(1, 0);
    const request = createPendingRequest();
    vi.mocked(deleteSwipeEvent).mockReturnValue(request.promise);
    const result = render(() => useUndoSwipe(vi.fn()));

    act(() => result.current.mutate(VARIABLES));
    await vi.waitFor(() => expect(counts()).toEqual([0, 0]));

    request.reject(new Error('mất mạng'));
    await vi.waitFor(() => expect(counts()).toEqual([1, 0]));
  });

  it('hai lượt thả tim chồng nhau cùng lỗi thì về đúng số ban đầu', async () => {
    savePlace(0, 0);
    const requests = [createPendingRequest(), createPendingRequest()] as const;
    vi.mocked(insertSwipeEvent)
      .mockReturnValueOnce(requests[0].promise)
      .mockReturnValueOnce(requests[1].promise);
    const result = render(() => ({
      before: useRecordSwipe(vi.fn()),
      after: useRecordSwipe(vi.fn()),
    }));

    act(() => {
      result.current.before.mutate(VARIABLES);
      result.current.after.mutate({ ...VARIABLES, eventId: 'e2' });
    });
    await vi.waitFor(() => expect(counts()).toEqual([2, 2]));

    requests[0].reject(new Error('mất mạng'));
    requests[1].reject(new Error('mất mạng'));
    await vi.waitFor(() => expect(counts()).toEqual([0, 0]));
  });
});
