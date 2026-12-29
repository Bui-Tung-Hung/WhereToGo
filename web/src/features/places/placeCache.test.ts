import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import {
  getCachedPlace,
  patchPlace,
  withCounts,
  withFavoritedAt,
  withPersonalLinks,
} from './placeCache';
import { QUERY_KEYS } from './queryKeys';
import type { PlaceWithRelations } from './types';

/** Tạo nhanh một `PlaceWithRelations` tối thiểu cho từng ca kiểm thử. */
function makePlace(id: string, overrides: Partial<PlaceWithRelations> = {}): PlaceWithRelations {
  return {
    id,
    userId: 'user-1',
    name: `Địa điểm ${id}`,
    address: null,
    latitude: null,
    longitude: null,
    googleMapsUrl: null,
    googlePlaceRef: null,
    rating: null,
    priceMinVnd: null,
    priceMaxVnd: null,
    notes: null,
    story: null,
    status: 'not_visited',
    openingHours: null,
    interestScore: 0,
    likeCount: 0,
    favoritedAt: null,
    reviewStatus: 'approved',
    reviewNote: null,
    deletedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    categoryIds: [],
    tagIds: [],
    photos: [],
    visitDates: [],
    ...overrides,
  };
}

describe('patchPlace', () => {
  it('chỉ đổi đúng địa điểm có id và trả mảng mới', () => {
    const places = [makePlace('a'), makePlace('b')];
    const result = patchPlace(places, 'b', (place) => withCounts(place, { score: 1, likes: 0 }));
    expect(result).not.toBe(places);
    expect(result?.[0]).toBe(places[0]);
    expect(result?.[1]?.interestScore).toBe(1);
    expect(places[1]?.interestScore).toBe(0);
  });

  it('cache chưa có (undefined) thì giữ nguyên undefined', () => {
    expect(patchPlace(undefined, 'a', (place) => place)).toBeUndefined();
  });
});

describe('withCounts', () => {
  it('M6. cộng riêng điểm và số lượt thả tim', () => {
    const place = makePlace('a', { interestScore: 2, likeCount: 1 });
    expect(withCounts(place, { score: 1, likes: 1 })).toMatchObject({
      interestScore: 3,
      likeCount: 2,
    });
    expect(withCounts(place, { score: -1, likes: 0 })).toMatchObject({
      interestScore: 1,
      likeCount: 1,
    });
  });

  it('M6. điểm xuống dưới 0 được, số lượt thả tim thì không', () => {
    expect(withCounts(makePlace('a'), { score: -1, likes: -1 })).toMatchObject({
      interestScore: -1,
      likeCount: 0,
    });
  });
});

describe('withPersonalLinks', () => {
  it('M6. chỉ đổi ngôi sao và số lượt thả tim', () => {
    const place = makePlace('a', { interestScore: 3, likeCount: 2, rating: 4 });
    const links = { favoritedAt: '2026-12-01T00:00:00.000Z', likeCount: 0 };
    expect(withPersonalLinks(place, links)).toEqual({ ...place, ...links });
  });
});

describe('getCachedPlace', () => {
  it('lấy trong danh sách trước, không có thì lấy bản của trang chi tiết', () => {
    const client = new QueryClient();
    expect(getCachedPlace(client, 'a')).toBeUndefined();

    const fromDetail = makePlace('a', { name: 'Trang chi tiết' });
    client.setQueryData(QUERY_KEYS.place('a'), fromDetail);
    expect(getCachedPlace(client, 'a')).toBe(fromDetail);

    const fromList = makePlace('a', { name: 'Danh sách' });
    client.setQueryData(QUERY_KEYS.places, [fromList]);
    expect(getCachedPlace(client, 'a')?.name).toBe('Danh sách');
  });
});

describe('withFavoritedAt', () => {
  it('đặt và bỏ thời điểm Yêu thích', () => {
    const favorited = withFavoritedAt(makePlace('a'), '2026-10-17T00:00:00.000Z');
    expect(favorited.favoritedAt).toBe('2026-10-17T00:00:00.000Z');
    expect(withFavoritedAt(favorited, null).favoritedAt).toBeNull();
  });
});
