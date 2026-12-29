import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCachedPlace } from '../places/placeCache';
import { savePersonalLinks } from '../places/placeService';
import { QUERY_KEYS } from '../places/queryKeys';
import type { PersonalLinks, PlaceWithRelations } from '../places/types';
import { PersonalViewProvider } from './PersonalViewProvider';
import { usePersonalView } from './usePersonalView';

interface FakeToast {
  message: string;
  color?: string;
  buttons?: { text: string; handler: () => void }[];
}

const toasts = vi.hoisted(() => ({ open: [] as unknown[] }));

/** Giống Ionic: mỗi chỗ gọi giữ một thông báo; đang mở mà gọi hiện thêm thì bị bỏ qua. */
vi.mock('@ionic/react', async (importOriginal) => {
  const { useRef } = await import('react');
  return {
    ...(await importOriginal<typeof import('@ionic/react')>()),
    useIonToast: () => {
      const current = useRef<unknown>(undefined);
      async function present(options: unknown): Promise<void> {
        if (current.current !== undefined) {
          return;
        }
        await Promise.resolve();
        current.current = options;
        toasts.open.push(options);
      }
      async function dismiss(): Promise<void> {
        await Promise.resolve();
        toasts.open = toasts.open.filter((toast) => toast !== current.current);
        current.current = undefined;
      }
      return [present, dismiss];
    },
  };
});
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user: { id: 'me' } }) }));
vi.mock('../places/placeService', () => ({ savePersonalLinks: vi.fn() }));

const STARRED_AT = '2026-12-01T00:00:00.000Z';
const NO_LINKS: PersonalLinks = { favoritedAt: null, likeCount: 0 };

function makePlace(id: string, links: PersonalLinks): PlaceWithRelations {
  return { id, name: `Quán ${id}`, userId: 'other', ...links } as PlaceWithRelations;
}

const LIKED = makePlace('tim', { favoritedAt: null, likeCount: 2 });
const STARRED = makePlace('sao', { favoritedAt: STARRED_AT, likeCount: 1 });

/** Các thông báo đang mở. */
function openToasts(): FakeToast[] {
  return toasts.open as FakeToast[];
}

/** Bấm "Hoàn tác" trên thông báo đang mở. */
function pressUndo(): void {
  act(() => openToasts()[0]?.buttons?.[0]?.handler());
}

/** Mở app với hai quán; `first` và `second` là hai nơi gọi khác nhau trong app. */
function openApp() {
  const client = new QueryClient();
  client.setQueryData(QUERY_KEYS.places, [LIKED, STARRED]);
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const { result, unmount } = renderHook(
    () => ({ first: usePersonalView(), second: usePersonalView() }),
    {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={client}>
          <PersonalViewProvider>{children}</PersonalViewProvider>
        </QueryClientProvider>
      ),
    },
  );
  return {
    client,
    invalidate,
    unmount,
    removeFromFirst: (place: PlaceWithRelations) =>
      act(() => result.current.first.removePlace(place)),
    removeFromSecond: (place: PlaceWithRelations) =>
      act(() => result.current.second.removePlace(place)),
    /** Ngôi sao và số lượt thả tim đang có trong bộ nhớ tạm. */
    links: (id: string): PersonalLinks | undefined => {
      const place = getCachedPlace(client, id);
      return place && { favoritedAt: place.favoritedAt, likeCount: place.likeCount };
    },
  };
}

/** Một lần lưu chưa xong, test tự cho xong hoặc cho lỗi. */
function createPendingSave() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  vi.mocked(savePersonalLinks).mockReturnValueOnce(promise);
  return { resolve, reject };
}

describe('useRemoveFromPersonal', () => {
  beforeEach(() => {
    toasts.open = [];
    vi.mocked(savePersonalLinks).mockReset().mockResolvedValue(undefined);
  });
  afterEach(cleanup);

  it('M9. gỡ thì mất ngay, lưu xong mới báo và tải lại danh sách', async () => {
    const app = openApp();
    const save = createPendingSave();
    app.removeFromFirst(LIKED);
    await vi.waitFor(() => expect(app.links('tim')).toEqual(NO_LINKS));
    expect(openToasts()).toEqual([]);
    expect(app.invalidate).not.toHaveBeenCalled();

    save.resolve();
    await vi.waitFor(() => expect(openToasts()).toHaveLength(1));
    expect(openToasts()[0]?.message).toBe('Đã gỡ khỏi Cá nhân: Quán tim.');
    expect(savePersonalLinks).toHaveBeenCalledWith('tim', NO_LINKS);
    expect(app.invalidate).toHaveBeenCalledWith({ queryKey: QUERY_KEYS.places });
    expect(app.links('sao')).toEqual({ favoritedAt: STARRED_AT, likeCount: 1 });
  });

  it('M9. quán có sao thì báo rõ đã bỏ Yêu thích; "Hoàn tác" gửi đúng giá trị cũ', async () => {
    const app = openApp();
    app.removeFromFirst(STARRED);
    await vi.waitFor(() => expect(openToasts()).toHaveLength(1));
    expect(openToasts()[0]?.message).toBe('Đã gỡ khỏi Cá nhân và bỏ Yêu thích: Quán sao.');

    pressUndo();
    const links = { favoritedAt: STARRED_AT, likeCount: 1 };
    await vi.waitFor(() => expect(openToasts()[0]?.message).toBe('Đã hoàn tác'));
    expect(savePersonalLinks).toHaveBeenLastCalledWith('sao', links);
    expect(app.links('sao')).toEqual(links);
    expect(openToasts()).toHaveLength(1);
  });

  it('M9. gỡ lỗi thì quán hiện lại, báo đỏ, không tải lại', async () => {
    const app = openApp();
    vi.mocked(savePersonalLinks).mockRejectedValueOnce(new Error('hỏng'));
    app.removeFromFirst(STARRED);
    await vi.waitFor(() => expect(openToasts()[0]?.color).toBe('danger'));
    expect(app.links('sao')).toEqual({ favoritedAt: STARRED_AT, likeCount: 1 });
    expect(app.invalidate).not.toHaveBeenCalled();
  });

  it('M9. hoàn tác lỗi thì quán vẫn ở trạng thái đã gỡ', async () => {
    const app = openApp();
    app.removeFromFirst(LIKED);
    await vi.waitFor(() => expect(openToasts()).toHaveLength(1));

    vi.mocked(savePersonalLinks).mockRejectedValueOnce(new Error('hỏng'));
    pressUndo();
    await vi.waitFor(() => expect(openToasts()[0]?.color).toBe('danger'));
    expect(app.links('tim')).toEqual(NO_LINKS);
  });

  it('M9. gỡ hai quán liền nhau thì chỉ còn thông báo của quán sau', async () => {
    const app = openApp();
    app.removeFromFirst(LIKED);
    await vi.waitFor(() => expect(openToasts()).toHaveLength(1));
    app.removeFromFirst(STARRED);
    await vi.waitFor(() => expect(openToasts()[0]?.message).toContain('Quán sao'));
    expect(openToasts()).toHaveLength(1);
  });

  it('M4, M9. gỡ ở hai nơi khác nhau, lưu xong cùng lúc: vẫn chỉ còn một thông báo', async () => {
    const app = openApp();
    const saves = [createPendingSave(), createPendingSave()] as const;
    app.removeFromFirst(LIKED);
    app.removeFromSecond(STARRED);
    await vi.waitFor(() => expect(savePersonalLinks).toHaveBeenCalledTimes(2));

    saves[0].resolve();
    saves[1].resolve();
    await vi.waitFor(() => expect(openToasts()[0]?.message).toContain('Quán sao'));
    expect(openToasts()).toHaveLength(1);
  });

  it('M9. lượt tải mang dữ liệu cũ về giữa lúc đang lưu: lưu xong vẫn đúng', async () => {
    const app = openApp();
    const removal = createPendingSave();
    app.removeFromFirst(LIKED);
    await vi.waitFor(() => expect(app.links('tim')).toEqual(NO_LINKS));
    app.client.setQueryData(QUERY_KEYS.places, [LIKED, STARRED]);
    removal.resolve();
    await vi.waitFor(() => expect(openToasts()).toHaveLength(1));
    expect(app.links('tim')).toEqual(NO_LINKS);

    const restore = createPendingSave();
    pressUndo();
    await vi.waitFor(() => expect(app.links('tim')?.likeCount).toBe(2));
    app.client.setQueryData(QUERY_KEYS.places, [makePlace('tim', NO_LINKS), STARRED]);
    restore.resolve();
    await vi.waitFor(() => expect(openToasts()[0]?.message).toBe('Đã hoàn tác'));
    expect(app.links('tim')?.likeCount).toBe(2);
  });

  it('M9. đã gắn sao lại rồi mới bấm "Hoàn tác" thì không gửi gì', async () => {
    const app = openApp();
    app.removeFromFirst(LIKED);
    await vi.waitFor(() => expect(openToasts()).toHaveLength(1));

    const starredAgain = makePlace('tim', { favoritedAt: STARRED_AT, likeCount: 0 });
    app.client.setQueryData(QUERY_KEYS.places, [starredAgain, STARRED]);
    pressUndo();
    await vi.waitFor(() =>
      expect(openToasts()[0]?.message).toBe('Quán này đã có lại trong Cá nhân.'),
    );
    expect(savePersonalLinks).toHaveBeenCalledTimes(1);
    expect(app.links('tim')?.favoritedAt).toBe(STARRED_AT);
  });
});
