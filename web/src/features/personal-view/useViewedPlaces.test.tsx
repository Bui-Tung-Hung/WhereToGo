import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlaceWithRelations } from '../places/types';
import { useViewedPlaces } from './useViewedPlaces';

const state = vi.hoisted(() => ({ isPersonal: false }));
vi.mock('../auth/useAuth', () => ({ useAuth: () => ({ user: { id: 'me' } }) }));
vi.mock('./usePersonalView', () => ({ usePersonalView: () => state }));

function makePlace(id: string, overrides: Partial<PlaceWithRelations>): PlaceWithRelations {
  return {
    id,
    userId: 'other',
    favoritedAt: null,
    likeCount: 0,
    ...overrides,
  } as PlaceWithRelations;
}

const PLACES = [
  makePlace('cua-minh', { userId: 'me' }),
  makePlace('nguoi-khac', {}),
  makePlace('da-tim', { likeCount: 1 }),
];

describe('useViewedPlaces', () => {
  beforeEach(() => {
    state.isPersonal = false;
  });

  it('M5. xem toàn bộ thì trả đúng mảng nhận vào', () => {
    expect(renderHook(() => useViewedPlaces(PLACES)).result.current).toBe(PLACES);
  });

  it('M5. xem Cá nhân thì chỉ còn quán của mình, vẽ lại không tạo mảng mới', () => {
    state.isPersonal = true;
    const { result, rerender } = renderHook(() => useViewedPlaces(PLACES));
    expect(result.current.map((place) => place.id)).toEqual(['cua-minh', 'da-tim']);

    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
