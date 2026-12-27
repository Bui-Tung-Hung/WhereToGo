import type { PlaceFormValues } from './placeSchema';
import type { PlaceWithRelations } from './types';

/**
 * Giá trị mặc định khi tạo địa điểm mới. Giờ mở cửa để `null` ("Chưa rõ giờ"), để không ai lưu nhầm một
 * giờ đoán sẵn (P1 PLAN-Y11.md).
 */
export function buildCreateDefaults(): PlaceFormValues {
  return {
    name: '',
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
    tagIds: [],
    categoryIds: [],
  };
}

/** Giá trị mặc định khi sửa, từ dữ liệu địa điểm đã tải. */
export function buildEditDefaults(place: PlaceWithRelations): PlaceFormValues {
  return {
    name: place.name,
    address: place.address,
    latitude: place.latitude,
    longitude: place.longitude,
    googleMapsUrl: place.googleMapsUrl,
    googlePlaceRef: place.googlePlaceRef,
    rating: place.rating,
    priceMinVnd: place.priceMinVnd,
    priceMaxVnd: place.priceMaxVnd,
    notes: place.notes,
    story: place.story,
    status: place.status,
    openingHours: place.openingHours,
    tagIds: place.tagIds,
    categoryIds: place.categoryIds,
  };
}
