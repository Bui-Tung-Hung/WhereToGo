import { describe, expect, it } from 'vitest';
import { createDefaultWeek } from '../opening-hours/openingHours';
import type { PlacePayload, PlacePayloadPhoto } from '../places/placePayload';
import { formatVndRange } from '../../shared/money/vnd';
import type { FacetId } from '../tags/facets';
import type { Tag } from '../tags/tagRepository';
import { buildDiffNames, diffPlacePayloads, EMPTY_VALUE } from './placeDiff';

function makeTag(id: string, facet: FacetId, name: string): Tag {
  return { id, name, facet, position: 1, categoryIds: ['cat-1'], createdAt: '2026-01-01' };
}

const NAMES = buildDiffNames(
  [
    { id: 'cat-1', name: 'Ăn sáng' },
    { id: 'cat-2', name: 'Cà phê' },
  ],
  [
    makeTag('tag-1', 'purpose', 'Ăn no'),
    makeTag('tag-2', 'purpose', 'Hẹn hò'),
    makeTag('tag-3', 'people', 'Hai người'),
  ],
);

function photo(id: string): PlacePayloadPhoto {
  return {
    id,
    storage_path: `u/p/${id}.jpg`,
    mime_type: null,
    width: null,
    height: null,
    size_bytes: null,
  };
}

/** Một dữ liệu quán thử; mỗi lần gọi trả bản mới. */
function makePayload(overrides: Partial<PlacePayload> = {}): PlacePayload {
  return {
    name: 'Phở khô',
    address: '12 Lê Lợi',
    latitude: 10.7712345,
    longitude: 106.7012345,
    google_maps_url: 'https://maps.app.goo.gl/abc',
    google_place_ref: 'ref-1',
    price_min_vnd: 20000,
    price_max_vnd: 60000,
    opening_hours: createDefaultWeek(),
    story: 'Câu chuyện',
    category_ids: ['cat-1', 'cat-2'],
    tag_ids: ['tag-1'],
    photos: [photo('a'), photo('b'), photo('c')],
    ...overrides,
  };
}

describe('diffPlacePayloads', () => {
  it('hai bên giống nhau thì không có thay đổi', () => {
    const diff = diffPlacePayloads(makePayload(), makePayload(), NAMES);
    expect(diff.hasChanges).toBe(false);
    expect(diff.fields).toEqual([]);
    expect(diff.photos).toEqual({ added: [], removed: [], reordered: false });
  });

  it('đổi tên thì có đúng 1 mục "Tên"', () => {
    const diff = diffPlacePayloads(makePayload(), makePayload({ name: 'Phở khô 2' }), NAMES);
    expect(diff.fields).toEqual([
      { key: 'name', label: 'Tên', before: 'Phở khô', after: 'Phở khô 2' },
    ]);
    expect(diff.hasChanges).toBe(true);
  });

  it('đổi giá thì "Khoảng giá" hiện bằng formatVndRange', () => {
    const diff = diffPlacePayloads(
      makePayload(),
      makePayload({ price_min_vnd: 30000, price_max_vnd: 70000 }),
      NAMES,
    );
    expect(diff.fields).toEqual([
      {
        key: 'price',
        label: 'Khoảng giá',
        before: formatVndRange(20000, 60000),
        after: formatVndRange(30000, 70000),
      },
    ]);
  });

  it('bỏ địa chỉ thì bên sau là "(trống)"', () => {
    const diff = diffPlacePayloads(makePayload(), makePayload({ address: null }), NAMES);
    expect(diff.fields).toEqual([
      { key: 'address', label: 'Địa chỉ', before: '12 Lê Lợi', after: EMPTY_VALUE },
    ]);
  });

  it('toạ độ chỉ khác ở chữ số thứ 7 sau dấu phẩy thì không đổi', () => {
    const diff = diffPlacePayloads(
      makePayload(),
      makePayload({ latitude: 10.77123451, longitude: 106.70123449 }),
      NAMES,
    );
    expect(diff.hasChanges).toBe(false);
  });

  it('giờ mở cửa null hiện "(chưa có)"; đổi giờ một ngày thì hiện đủ 7 ngày', () => {
    const noHours = diffPlacePayloads(makePayload(), makePayload({ opening_hours: null }), NAMES);
    expect(noHours.fields[0]?.after).toBe('(chưa có)');

    const week = createDefaultWeek();
    week.mon = [{ open: '09:00', close: '21:00' }];
    const changed = diffPlacePayloads(makePayload(), makePayload({ opening_hours: week }), NAMES);
    expect(changed.fields).toHaveLength(1);
    expect(changed.fields[0]?.key).toBe('openingHours');
    expect(changed.fields[0]?.after.startsWith('T2: 09:00–21:00; T3: ')).toBe(true);
    expect(changed.fields[0]?.after.split('; ')).toHaveLength(7);
  });

  it('nhóm cùng tập khác thứ tự thì không đổi', () => {
    const diff = diffPlacePayloads(
      makePayload(),
      makePayload({ category_ids: ['cat-2', 'cat-1'] }),
      NAMES,
    );
    expect(diff.hasChanges).toBe(false);
  });

  it('nhóm không còn tên hiện "(nhóm đã xoá)", tầng bỏ hết hiện "(trống)"', () => {
    const diff = diffPlacePayloads(
      makePayload(),
      makePayload({ category_ids: ['cat-1', 'cat-gone'], tag_ids: [] }),
      NAMES,
    );
    expect(diff.fields).toEqual([
      {
        key: 'categories',
        label: 'Nhóm',
        before: 'Ăn sáng, Cà phê',
        after: '(nhóm đã xoá), Ăn sáng',
      },
      { key: 'purpose', label: 'Mục đích', before: 'Ăn no', after: EMPTY_VALUE },
    ]);
  });

  it('F9. đổi ở hai tầng thì có hai mục, theo thứ tự tầng', () => {
    const diff = diffPlacePayloads(
      makePayload(),
      makePayload({ tag_ids: ['tag-3', 'tag-2', 'tag-1'] }),
      NAMES,
    );
    expect(diff.fields).toEqual([
      { key: 'purpose', label: 'Mục đích', before: 'Ăn no', after: 'Ăn no, Hẹn hò' },
      { key: 'people', label: 'Số người', before: EMPTY_VALUE, after: 'Hai người' },
    ]);
  });

  it('F9. chỉ khác nhau ở lựa chọn đã xoá thì không có thay đổi', () => {
    const diff = diffPlacePayloads(
      makePayload(),
      makePayload({ tag_ids: ['tag-gone', 'tag-1'] }),
      NAMES,
    );
    expect(diff.hasChanges).toBe(false);
  });

  it('ảnh thêm và ảnh bỏ', () => {
    const diff = diffPlacePayloads(
      makePayload(),
      makePayload({ photos: [photo('a'), photo('c'), photo('d')] }),
      NAMES,
    );
    expect(diff.photos.added.map((item) => item.id)).toEqual(['d']);
    expect(diff.photos.removed.map((item) => item.id)).toEqual(['b']);
    expect(diff.photos.reordered).toBe(false);
    expect(diff.hasChanges).toBe(true);
  });

  it('chỉ đổi thứ tự ảnh', () => {
    const diff = diffPlacePayloads(
      makePayload(),
      makePayload({ photos: [photo('c'), photo('a'), photo('b')] }),
      NAMES,
    );
    expect(diff.photos).toEqual({ added: [], removed: [], reordered: true });
    expect(diff.fields).toEqual([]);
    expect(diff.hasChanges).toBe(true);
  });
});
