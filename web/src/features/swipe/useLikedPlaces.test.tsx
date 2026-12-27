import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PlaceWithRelations } from '../places/types';
import { useLikedPlaces } from './useLikedPlaces';

function placesById(...ids: string[]): ReadonlyMap<string, PlaceWithRelations> {
  return new Map(ids.map((id) => [id, { id } as PlaceWithRelations]));
}

function renderLiked() {
  const view = renderHook(({ places }) => useLikedPlaces(places), {
    initialProps: { places: placesById('a', 'b') },
  });
  act(() => {
    view.result.current.recordSwipe({ placeId: 'a', direction: 'like', eventId: 'e0' });
    view.result.current.recordSwipe({ placeId: 'b', direction: 'like', eventId: 'e1' });
  });
  return view;
}

describe('useLikedPlaces', () => {
  it('V4. quán bị xoá khỏi kho thì không còn trong danh sách', () => {
    const { result, rerender } = renderLiked();
    expect(result.current.likedPlaces.map((place) => place.id)).toEqual(['a', 'b']);

    rerender({ places: placesById('b') });

    expect(result.current.likedPlaces.map((place) => place.id)).toEqual(['b']);
  });

  it('V4. gỡ một lượt thì quán của lượt đó rời danh sách', () => {
    const { result } = renderLiked();

    act(() => result.current.revertSwipe('e0'));

    expect(result.current.likedPlaces.map((place) => place.id)).toEqual(['b']);
  });

  it('V4. clear() về rỗng', () => {
    const { result } = renderLiked();

    act(() => result.current.clear());

    expect(result.current.likedPlaces).toEqual([]);
  });
});
