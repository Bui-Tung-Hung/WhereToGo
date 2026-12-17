import { describe, expect, it } from 'vitest';
import { createDefaultWeek } from '../opening-hours/openingHours';
import { buildPlacePayload, toPayloadPhoto, type PlacePayloadPhoto } from './placePayload';
import type { PlaceInput } from './types';

/** Các trường form đầy đủ cho một quán thử. */
function makeInput(overrides: Partial<PlaceInput> = {}): PlaceInput {
  return {
    name: 'Phở khô',
    address: '12 Lê Lợi',
    latitude: 10.77,
    longitude: 106.7,
    googleMapsUrl: 'https://maps.app.goo.gl/abc',
    googlePlaceRef: 'ref-1',
    rating: 4,
    priceMinVnd: 30000,
    priceMaxVnd: 60000,
    notes: 'Ghi chú riêng',
    story: 'Câu chuyện',
    status: 'visited',
    openingHours: createDefaultWeek(),
    tagIds: ['tag-1'],
    categoryIds: ['cat-1', 'cat-2'],
    ...overrides,
  };
}

/** Một ảnh mới vừa tải lên. */
function makeUploadedPhoto(id: string): PlacePayloadPhoto {
  return {
    id,
    storage_path: `user-1/place-1/${id}.jpg`,
    mime_type: 'image/jpeg',
    width: 800,
    height: 600,
    size_bytes: 1234,
  };
}

describe('buildPlacePayload', () => {
  it('chép đúng 10 trường chung, nhóm và nhãn theo tên cột DB', () => {
    const input = makeInput();
    const payload = buildPlacePayload(input, []);
    expect(payload).toEqual({
      name: 'Phở khô',
      address: '12 Lê Lợi',
      latitude: 10.77,
      longitude: 106.7,
      google_maps_url: 'https://maps.app.goo.gl/abc',
      google_place_ref: 'ref-1',
      price_min_vnd: 30000,
      price_max_vnd: 60000,
      opening_hours: input.openingHours,
      story: 'Câu chuyện',
      category_ids: ['cat-1', 'cat-2'],
      tag_ids: ['tag-1'],
      photos: [],
    });
  });

  it('không có trạng thái, sao, ghi chú (phần riêng)', () => {
    const payload = buildPlacePayload(makeInput(), []);
    expect(payload).not.toHaveProperty('status');
    expect(payload).not.toHaveProperty('rating');
    expect(payload).not.toHaveProperty('notes');
  });

  it('giữ đúng thứ tự ảnh', () => {
    const photos = [makeUploadedPhoto('b'), makeUploadedPhoto('a'), makeUploadedPhoto('c')];
    const payload = buildPlacePayload(makeInput(), photos);
    expect(payload.photos.map((photo) => photo.id)).toEqual(['b', 'a', 'c']);
  });
});

describe('toPayloadPhoto', () => {
  it('chỉ giữ id và đường dẫn, 4 trường phụ là null', () => {
    expect(
      toPayloadPhoto({
        id: 'photo-1',
        storagePath: 'user-1/place-1/photo-1.jpg',
        position: 3,
        createdAt: '2026-12-01T00:00:00.000Z',
      }),
    ).toEqual({
      id: 'photo-1',
      storage_path: 'user-1/place-1/photo-1.jpg',
      mime_type: null,
      width: null,
      height: null,
      size_bytes: null,
    });
  });
});
