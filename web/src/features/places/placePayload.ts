import type { OpeningHours } from '../opening-hours/openingHours';
import type { PhotoRef, PlaceInput } from './types';

/**
 * Một ảnh trong dữ liệu quán gửi cho các hàm database (P3 PLAN-SELFHOST-2B.md), tên khoá theo
 * cột DB. Ảnh đã có của quán chỉ cần `id` và `storage_path`: database tự điền phần còn lại.
 */
export interface PlacePayloadPhoto {
  id: string;
  storage_path: string;
  mime_type: string | null;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
}

/**
 * Dữ liệu đầy đủ phần chung của một quán (P3 PLAN-SELFHOST-2B.md): 10 trường chung, nhóm, nhãn
 * và danh sách ảnh theo thứ tự hiện (vị trí = chỉ số). Luôn gửi đủ trạng thái, không chỉ phần
 * đổi. Cùng dạng với ảnh chụp của một phiên bản trong `place_versions`.
 */
export interface PlacePayload {
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  google_maps_url: string | null;
  google_place_ref: string | null;
  price_min_vnd: number | null;
  price_max_vnd: number | null;
  opening_hours: OpeningHours | null;
  story: string | null;
  category_ids: string[];
  tag_ids: string[];
  photos: PlacePayloadPhoto[];
}

/**
 * Dựng dữ liệu quán từ các trường form và danh sách ảnh cuối cùng. Không có trạng thái, sao,
 * ghi chú: đó là phần riêng, ghi riêng qua `upsertPersonalState`.
 *
 * @param input Các trường form đã kiểm định.
 * @param photos Ảnh của quán theo thứ tự hiện.
 */
export function buildPlacePayload(
  input: PlaceInput,
  photos: readonly PlacePayloadPhoto[],
): PlacePayload {
  return {
    name: input.name,
    address: input.address,
    latitude: input.latitude,
    longitude: input.longitude,
    google_maps_url: input.googleMapsUrl,
    google_place_ref: input.googlePlaceRef,
    price_min_vnd: input.priceMinVnd,
    price_max_vnd: input.priceMaxVnd,
    opening_hours: input.openingHours,
    story: input.story,
    category_ids: [...input.categoryIds],
    tag_ids: [...input.tagIds],
    photos: [...photos],
  };
}

/** Đổi một ảnh đã có của quán sang phần tử `photos` của dữ liệu quán (database tự điền 4 trường phụ). */
export function toPayloadPhoto(photo: PhotoRef): PlacePayloadPhoto {
  return {
    id: photo.id,
    storage_path: photo.storagePath,
    mime_type: null,
    width: null,
    height: null,
    size_bytes: null,
  };
}
