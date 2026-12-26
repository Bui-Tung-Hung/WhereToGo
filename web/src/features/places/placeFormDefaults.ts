import { createDefaultWeek } from '../opening-hours/openingHours';
import type { PlaceFormValues } from './placeSchema';
import type { PlaceWithRelations } from './types';

/** Giá trị mặc định khi tạo địa điểm mới (D18: mặc định giờ 08:00–22:00 mọi ngày). */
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
    openingHours: createDefaultWeek(),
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
