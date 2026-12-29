import type { QueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from './queryKeys';
import type { PersonalLinks, PlaceWithRelations } from './types';

/** Hàm biến đổi một địa điểm (trả bản mới, không sửa bản cũ). */
export type PlacePatch = (place: PlaceWithRelations) => PlaceWithRelations;

/**
 * Trả bản sao của danh sách `places` trong đó chỉ địa điểm có `id` được biến đổi bằng `patch`.
 * `places` là `undefined` (chưa có cache) thì trả `undefined`.
 */
export function patchPlace(
  places: readonly PlaceWithRelations[] | undefined,
  id: string,
  patch: PlacePatch,
): PlaceWithRelations[] | undefined {
  if (!places) {
    return undefined;
  }
  return places.map((place) => (place.id === id ? patch(place) : place));
}

/** Một lượt vuốt đổi điểm hứng thú và số lượt thả tim bao nhiêu. */
export interface CountChange {
  score: number;
  likes: number;
}

/** Cộng `change` vào điểm hứng thú và số lượt thả tim; số lượt thả tim thấp nhất là 0, như ở database. */
export function withCounts(place: PlaceWithRelations, change: CountChange): PlaceWithRelations {
  return {
    ...place,
    interestScore: place.interestScore + change.score,
    likeCount: Math.max(place.likeCount + change.likes, 0),
  };
}

/** Đặt ngôi sao và số lượt thả tim của địa điểm. */
export function withPersonalLinks(
  place: PlaceWithRelations,
  { favoritedAt, likeCount }: PersonalLinks,
): PlaceWithRelations {
  return { ...place, favoritedAt, likeCount };
}

/** Đặt `favoritedAt` của địa điểm. */
export function withFavoritedAt(
  place: PlaceWithRelations,
  favoritedAt: string | null,
): PlaceWithRelations {
  return { ...place, favoritedAt };
}

/**
 * Áp `patch` lên địa điểm `id` trong cache `['places']` và `['places', id]` (nếu có), dùng cho
 * cập nhật lạc quan (không tải lại cả danh sách).
 */
export function applyPlacePatch(queryClient: QueryClient, id: string, patch: PlacePatch): void {
  queryClient.setQueryData<PlaceWithRelations[]>(QUERY_KEYS.places, (places) =>
    patchPlace(places, id, patch),
  );
  queryClient.setQueryData<PlaceWithRelations>(QUERY_KEYS.place(id), (place) =>
    place ? patch(place) : place,
  );
}

/** Địa điểm `id` đang có trong bộ nhớ tạm: trong danh sách, không có thì bản riêng của trang chi tiết. */
export function getCachedPlace(
  queryClient: QueryClient,
  id: string,
): PlaceWithRelations | undefined {
  return (
    queryClient
      .getQueryData<PlaceWithRelations[]>(QUERY_KEYS.places)
      ?.find((place) => place.id === id) ??
    queryClient.getQueryData<PlaceWithRelations>(QUERY_KEYS.place(id))
  );
}
