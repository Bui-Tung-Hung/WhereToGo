import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readPersonalView, savePersonalView } from './personalViewStorage';
import { PersonalViewProvider } from './PersonalViewProvider';
import { usePersonalView } from './usePersonalView';

const auth = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock('../auth/useAuth', () => ({
  useAuth: () => ({ user: auth.userId === null ? null : { id: auth.userId } }),
}));

/** Mở app bằng tài khoản `userId`, ghi lại `isPersonal` của từng lần vẽ. */
function openApp(userId: string | null) {
  auth.userId = userId;
  const client = new QueryClient();
  const renders: boolean[] = [];
  const { result, rerender } = renderHook(
    () => {
      const view = usePersonalView();
      renders.push(view.isPersonal);
      return view;
    },
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={client}>
          <PersonalViewProvider>{children}</PersonalViewProvider>
        </QueryClientProvider>
      ),
    },
  );
  return {
    renders,
    view: () => result.current,
    /** Đổi tài khoản; `null` là đăng xuất. */
    switchUser: (nextUserId: string | null) => {
      auth.userId = nextUserId;
      rerender();
    },
  };
}

describe('PersonalViewProvider', () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it('M4. lần đầu xem toàn bộ; bật, tắt, "Xem toàn bộ" đều được nhớ', () => {
    const app = openApp('a');
    expect(app.view().isPersonal).toBe(false);

    act(() => app.view().toggle());
    expect(app.view().isPersonal).toBe(true);
    expect(readPersonalView('a')).toBe(true);

    act(() => app.view().toggle());
    expect(app.view().isPersonal).toBe(false);
    expect(readPersonalView('a')).toBe(false);

    act(() => app.view().toggle());
    act(() => app.view().showAll());
    expect(app.view().isPersonal).toBe(false);
    expect(readPersonalView('a')).toBe(false);
  });

  it('M4. lần trước đang bật thì bật ngay từ lần vẽ đầu', () => {
    savePersonalView('a', true);
    expect(openApp('a').renders).not.toContain(false);
  });

  it('M4. đổi tài khoản thì theo lựa chọn của tài khoản đó, đổi lại vẫn đúng', () => {
    const app = openApp('a');
    act(() => app.view().toggle());

    app.switchUser('b');
    expect(app.view().isPersonal).toBe(false);

    app.switchUser('a');
    expect(app.view().isPersonal).toBe(true);
  });

  it('M4. đăng xuất thì tắt, bấm cũng không ghi gì', () => {
    const app = openApp('a');
    act(() => app.view().toggle());
    app.switchUser(null);
    expect(app.view().isPersonal).toBe(false);

    const savedKeys = localStorage.length;
    act(() => app.view().toggle());
    act(() => app.view().showAll());
    expect(app.view().isPersonal).toBe(false);
    expect(localStorage.length).toBe(savedKeys);
    expect(readPersonalView('a')).toBe(true);
  });
});
