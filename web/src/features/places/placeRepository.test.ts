import { describe, expect, it, vi } from 'vitest';

// mapPlaceRow là hàm thuần; chặn client Supabase thật (cần biến môi trường) khi import repository.
vi.mock('../../lib/supabaseClient', () => ({ supabase: {} }));

import { mapPlaceRow, type PlaceRelationsRow } from './placeRepository';

/** Tạo nhanh một dòng `places` kèm bảng con như PostgREST trả về. */
function makeRow(overrides: Partial<PlaceRelationsRow> = {}): PlaceRelationsRow {
  return {
    id: 'place-1',
    user_id: 'creator-1',
    name: 'Phở khô',
    address: null,
    latitude: null,
    longitude: null,
    google_maps_url: null,
    google_place_ref: null,
    price_min_vnd: null,
    price_max_vnd: null,
    story: null,
    opening_hours: null,
    review_status: 'approved',
    review_note: null,
    deleted_at: null,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-02T00:00:00.000Z',
    place_user_state: [],
    place_categories: [],
    place_tags: [],
    photos: [],
    visits: [],
    ...overrides,
  };
}

describe('mapPlaceRow', () => {
  it('lấy đúng 6 trường riêng từ dòng place_user_state', () => {
    const place = mapPlaceRow(
      makeRow({
        place_user_state: [
          {
            rating: 4,
            notes: 'Ngon',
            status: 'visited',
            interest_score: -2,
            like_count: 3,
            favorited_at: '2026-12-03T00:00:00.000Z',
          },
        ],
      }),
    );
    expect(place.rating).toBe(4);
    expect(place.notes).toBe('Ngon');
    expect(place.status).toBe('visited');
    expect(place.interestScore).toBe(-2);
    expect(place.likeCount).toBe(3);
    expect(place.favoritedAt).toBe('2026-12-03T00:00:00.000Z');
  });

  it('chưa có dòng place_user_state thì dùng mặc định', () => {
    const place = mapPlaceRow(makeRow({ place_user_state: [] }));
    expect(place.rating).toBeNull();
    expect(place.notes).toBeNull();
    expect(place.status).toBe('not_visited');
    expect(place.interestScore).toBe(0);
    expect(place.likeCount).toBe(0);
    expect(place.favoritedAt).toBeNull();
  });

  it('giữ người tạo và trạng thái duyệt', () => {
    const place = mapPlaceRow(makeRow({ user_id: 'creator-2', review_status: 'pending' }));
    expect(place.userId).toBe('creator-2');
    expect(place.reviewStatus).toBe('pending');
  });

  it('chép đúng lý do từ chối và thời điểm xoá mềm', () => {
    const place = mapPlaceRow(
      makeRow({
        review_status: 'rejected',
        review_note: 'Thiếu địa chỉ',
        deleted_at: '2026-12-15T00:00:00.000Z',
      }),
    );
    expect(place.reviewNote).toBe('Thiếu địa chỉ');
    expect(place.deletedAt).toBe('2026-12-15T00:00:00.000Z');
  });

  it('vẫn sắp ảnh theo position tăng dần', () => {
    const place = mapPlaceRow(
      makeRow({
        photos: [
          { id: 'b', storage_path: 'u/p/b.jpg', position: 2, created_at: '2026-12-01T00:00:00Z' },
          { id: 'a', storage_path: 'u/p/a.jpg', position: 0, created_at: '2026-12-01T00:00:00Z' },
        ],
      }),
    );
    expect(place.photos.map((photo) => photo.id)).toEqual(['a', 'b']);
  });
});
