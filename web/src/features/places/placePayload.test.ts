import { describe, expect, it } from 'vitest';
import { createDefaultWeek } from '../opening-hours/openingHours';
import { ValidationError } from '../../lib/errors';
import {
  buildPlacePayload,
  keptPayloadPhotos,
  parsePlacePayload,
  placeToPayload,
  toPayloadPhoto,
  type PlacePayloadPhoto,
} from './placePayload';
import type { PhotoRef, PlaceInput, PlaceWithRelations } from './types';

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

/** Một ảnh đã có của quán. */
function makePhotoRef(id: string, position: number): PhotoRef {
  return {
    id,
    storagePath: `user-1/place-1/${id}.jpg`,
    position,
    createdAt: '2026-12-01T00:00:00.000Z',
  };
}

/** Một quán đầy đủ cho thử `placeToPayload`. */
function makePlace(): PlaceWithRelations {
  const input = makeInput();
  return {
    id: 'place-1',
    userId: 'user-1',
    name: input.name,
    address: input.address,
    latitude: input.latitude,
    longitude: input.longitude,
    googleMapsUrl: input.googleMapsUrl,
    googlePlaceRef: input.googlePlaceRef,
    rating: 4,
    priceMinVnd: input.priceMinVnd,
    priceMaxVnd: input.priceMaxVnd,
    notes: 'Ghi chú riêng',
    story: input.story,
    status: 'visited',
    openingHours: input.openingHours,
    interestScore: 0,
    likeCount: 0,
    favoritedAt: null,
    reviewStatus: 'approved',
    reviewNote: null,
    deletedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    categoryIds: ['cat-1', 'cat-2'],
    tagIds: ['tag-1'],
    photos: [makePhotoRef('p2', 0), makePhotoRef('p1', 1)],
    visitDates: [],
  };
}

describe('placeToPayload', () => {
  it('trả phần chung hiện tại theo tên cột DB, ảnh theo thứ tự hiện', () => {
    const place = makePlace();
    expect(placeToPayload(place)).toEqual({
      ...buildPlacePayload(makeInput(), []),
      photos: [toPayloadPhoto(place.photos[0]!), toPayloadPhoto(place.photos[1]!)],
    });
  });

  it('không có phần riêng (trạng thái, sao, ghi chú)', () => {
    const payload = placeToPayload(makePlace());
    expect(payload).not.toHaveProperty('status');
    expect(payload).not.toHaveProperty('rating');
    expect(payload).not.toHaveProperty('notes');
  });
});

describe('keptPayloadPhotos', () => {
  it('bỏ ảnh bị gỡ, giữ thứ tự các ảnh còn lại', () => {
    const current = [makePhotoRef('a', 0), makePhotoRef('b', 1), makePhotoRef('c', 2)];
    const kept = keptPayloadPhotos(current, [makePhotoRef('b', 1)]);
    expect(kept.map((photo) => photo.id)).toEqual(['a', 'c']);
  });

  it('không gỡ ảnh nào thì giữ đủ', () => {
    const current = [makePhotoRef('a', 0), makePhotoRef('b', 1)];
    expect(keptPayloadPhotos(current, []).map((photo) => photo.id)).toEqual(['a', 'b']);
  });
});

describe('parsePlacePayload', () => {
  it('nhận dữ liệu đúng dạng', () => {
    const payload = buildPlacePayload(makeInput(), [makeUploadedPhoto('a')]);
    expect(parsePlacePayload(payload)).toEqual(payload);
  });

  it('ném ValidationError khi không phải object', () => {
    expect(() => parsePlacePayload(null)).toThrow(ValidationError);
    expect(() => parsePlacePayload('abc')).toThrow(ValidationError);
    expect(() => parsePlacePayload([])).toThrow(ValidationError);
  });

  it('ném ValidationError khi thiếu tên hoặc danh sách', () => {
    const payload = buildPlacePayload(makeInput(), []);
    expect(() => parsePlacePayload({ ...payload, name: 1 })).toThrow(ValidationError);
    expect(() => parsePlacePayload({ ...payload, category_ids: null })).toThrow(ValidationError);
    expect(() => parsePlacePayload({ ...payload, tag_ids: 'x' })).toThrow(ValidationError);
    expect(() => parsePlacePayload({ ...payload, photos: undefined })).toThrow(ValidationError);
  });
});
