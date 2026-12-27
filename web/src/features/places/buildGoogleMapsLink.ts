import type { Place } from './types';

/** Các trường của `Place` cần để dựng link Google Maps (dùng `Pick` để hàm dễ kiểm thử/tái sử dụng). */
export type PlaceForMapsLink = Pick<
  Place,
  'googleMapsUrl' | 'latitude' | 'longitude' | 'name' | 'address'
>;

/**
 * Link Google Maps trỏ đúng quán: link đã lưu (link gốc người dùng đã dán), rồi tới toạ độ; không có cả
 * hai thì `null`.
 */
export function exactMapsLink(
  place: Pick<PlaceForMapsLink, 'googleMapsUrl' | 'latitude' | 'longitude'>,
): string | null {
  if (place.googleMapsUrl) {
    return place.googleMapsUrl;
  }

  if (place.latitude !== null && place.longitude !== null) {
    return `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`;
  }

  return null;
}

/**
 * Xây link Google Maps để mở một địa điểm ở ngoài app, theo thứ tự ưu tiên
 * (mục 6.6 PLAN.md):
 * 1. Link trỏ đúng quán ({@link exactMapsLink}).
 * 2. Tên (kèm địa chỉ nếu có), nếu có tên: chỉ là tìm kiếm nên có thể ra quán khác.
 * 3. Không có gì dùng được → `null`.
 */
export function buildGoogleMapsLink(place: PlaceForMapsLink): string | null {
  const exactLink = exactMapsLink(place);
  if (exactLink) {
    return exactLink;
  }

  if (place.name) {
    const query = place.address ? `${place.name}, ${place.address}` : place.name;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  return null;
}
