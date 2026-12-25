import { describe, expect, it } from 'vitest';
import { placeFormSchema, type PlaceFormValues } from './placeSchema';

/** Một bộ giá trị form hợp lệ tối thiểu; `overrides` ghi đè từng trường. */
function makeValues(overrides: Partial<PlaceFormValues> = {}): PlaceFormValues {
  return {
    name: 'Phở Thìn',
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
    categoryIds: [crypto.randomUUID()],
    tagIds: [],
    ...overrides,
  };
}

describe('placeFormSchema', () => {
  it('chấp nhận dữ liệu hợp lệ', () => {
    expect(placeFormSchema.safeParse(makeValues()).success).toBe(true);
  });

  it('bắt buộc chọn ít nhất một nhóm', () => {
    const result = placeFormSchema.safeParse(makeValues({ categoryIds: [] }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Chọn ít nhất một nhóm');
  });

  it('link Google Maps: cắt khoảng trắng hai đầu, và được để trống', () => {
    const trimmed = placeFormSchema.safeParse(
      makeValues({ googleMapsUrl: '  https://maps.app.goo.gl/AbCd123 ' }),
    );
    expect(trimmed.data?.googleMapsUrl).toBe('https://maps.app.goo.gl/AbCd123');
    expect(placeFormSchema.safeParse(makeValues({ googleMapsUrl: null })).success).toBe(true);
  });

  it('từ chối link không phải Google Maps', () => {
    const result = placeFormSchema.safeParse(
      makeValues({ googleMapsUrl: 'https://google.abc.xyz/maps' }),
    );
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Link Google Maps không hợp lệ');
  });

  it('từ chối link Google Maps có ký tự ẩn ở giữa', () => {
    const result = placeFormSchema.safeParse(
      makeValues({ googleMapsUrl: 'https://www.google.com/maps/a\u0001b' }),
    );
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Link Google Maps không hợp lệ');
  });

  it('câu chuyện tối đa 5000 ký tự', () => {
    const result = placeFormSchema.safeParse(makeValues({ story: 'a'.repeat(5001) }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Câu chuyện tối đa 5000 ký tự');
  });

  it('câu chuyện đúng 5000 ký tự vẫn hợp lệ', () => {
    expect(placeFormSchema.safeParse(makeValues({ story: 'a'.repeat(5000) })).success).toBe(true);
  });
});
