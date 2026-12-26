import { describe, expect, it } from 'vitest';
import {
  placeFormSchema,
  placeFormSchemaWithLocation,
  withPurposeRule,
  type PlaceFormValues,
} from './placeSchema';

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

describe('placeFormSchemaWithLocation', () => {
  it('báo lỗi ở latitude khi thiếu vị trí, đạt khi đủ (L1)', () => {
    const missing = placeFormSchemaWithLocation.safeParse(makeValues());
    expect(missing.error?.issues).toEqual([
      expect.objectContaining({ path: ['latitude'], message: 'Cần có vị trí của quán' }),
    ]);
    const complete = makeValues({ latitude: 10.77253, longitude: 106.69804 });
    expect(placeFormSchemaWithLocation.safeParse(complete).success).toBe(true);
  });

  it('thiếu cả tên lẫn vị trí thì báo cả hai lỗi một lần', () => {
    const result = placeFormSchemaWithLocation.safeParse(makeValues({ name: '' }));
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(['name', 'latitude']);
  });

  it('vẫn giữ các điều kiện của schema gốc', () => {
    const location = { latitude: 10.77253, longitude: 106.69804 };
    const halfLocation = makeValues({ ...location, longitude: null });
    const reversedPrice = makeValues({ ...location, priceMinVnd: 50_000, priceMaxVnd: 20_000 });
    expect(placeFormSchemaWithLocation.safeParse(halfLocation).success).toBe(false);
    expect(placeFormSchemaWithLocation.safeParse(reversedPrice).success).toBe(false);
  });

  it('schema gốc vẫn nhận quán cũ chưa có vị trí (L2)', () => {
    expect(placeFormSchema.safeParse(makeValues()).success).toBe(true);
  });
});

describe('withPurposeRule', () => {
  const PURPOSE_ERROR = 'Chọn ít nhất một mục đích';
  const purposeId = crypto.randomUUID();
  const schema = withPurposeRule(
    placeFormSchemaWithLocation,
    ({ tagIds }) => !tagIds.includes(purposeId),
    PURPOSE_ERROR,
  );
  const location = { latitude: 10.77253, longitude: 106.69804 };

  function errorsOf(values: PlaceFormValues): [PropertyKey | undefined, string][] {
    const issues = schema.safeParse(values).error?.issues ?? [];
    return issues.map((issue) => [issue.path[0], issue.message]);
  }

  it('F7. thiếu Mục đích báo cùng lúc với thiếu tên và vị trí', () => {
    expect(errorsOf(makeValues({ name: '' }))).toEqual([
      ['name', 'Tên không được để trống'],
      ['latitude', 'Cần có vị trí của quán'],
      ['tagIds', PURPOSE_ERROR],
    ]);
  });

  it('F7. chưa chọn nhóm thì chỉ báo thiếu nhóm', () => {
    expect(errorsOf(makeValues({ ...location, categoryIds: [] }))).toEqual([
      ['categoryIds', 'Chọn ít nhất một nhóm'],
    ]);
  });

  it('F7. có Mục đích thì hợp lệ; schema không gắn điều kiện thì như cũ', () => {
    expect(errorsOf(makeValues({ ...location, tagIds: [purposeId] }))).toEqual([]);
    expect(placeFormSchemaWithLocation.safeParse(makeValues(location)).success).toBe(true);
  });
});
