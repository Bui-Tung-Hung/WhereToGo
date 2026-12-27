import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
