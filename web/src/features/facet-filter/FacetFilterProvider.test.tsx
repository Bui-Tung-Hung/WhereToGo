import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PRICE_SEGMENTS } from '../../shared/money/priceSegments';
import { EMPTY_SELECTION } from './facetFilter';
import { FacetFilterProvider } from './FacetFilterProvider';
import { useFacetFilter } from './useFacetFilter';

const auth = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock('../auth/useAuth', () => ({
  useAuth: () => ({ user: auth.userId === null ? null : { id: auth.userId } }),
}));

const [STUDENT = null] = PRICE_SEGMENTS;

/** Mở app bằng tài khoản `userId`. */
function openApp(userId: string) {
  auth.userId = userId;
  const { result, rerender } = renderHook(() => useFacetFilter(), {
    wrapper: FacetFilterProvider,
  });
  return {
    filter: () => result.current,
    /** Đổi tài khoản; `null` là đăng xuất. */
    switchUser: (nextUserId: string | null) => {
      auth.userId = nextUserId;
      rerender();
    },
  };
}

/** Chọn đủ cả ba loại. */
function chooseEverything({ filter }: ReturnType<typeof openApp>): void {
  act(() => filter().toggleTag('date'));
  act(() => filter().choosePrice(STUDENT));
  act(() => filter().toggleOpenNow());
}

describe('FacetFilterProvider', () => {
  afterEach(cleanup);

  it('chọn, bỏ chọn một tầng, bỏ lọc', () => {
    const app = openApp('a');
    chooseEverything(app);
    act(() => app.filter().toggleTag('rice'));
    expect(app.filter().selection).toEqual({
      tagIds: ['date', 'rice'],
      priceSegment: STUDENT,
      isOpenNow: true,
    });
    act(() => app.filter().clearTags(['date', 'full']));
    expect(app.filter().selection.tagIds).toEqual(['rice']);
    act(() => app.filter().clearAll());
    expect(app.filter().selection).toEqual(EMPTY_SELECTION);
  });

  it('L12. đổi tài khoản thì về trống, đổi lại cũng trống', () => {
    const app = openApp('a');
    chooseEverything(app);
    app.switchUser('b');
    expect(app.filter().selection).toEqual(EMPTY_SELECTION);
    app.switchUser('a');
    expect(app.filter().selection).toEqual(EMPTY_SELECTION);
  });

  it('L12. đăng xuất rồi đăng nhập lại thì về trống', () => {
    const app = openApp('a');
    chooseEverything(app);
    app.switchUser(null);
    app.switchUser('a');
    expect(app.filter().selection).toEqual(EMPTY_SELECTION);
  });
});
