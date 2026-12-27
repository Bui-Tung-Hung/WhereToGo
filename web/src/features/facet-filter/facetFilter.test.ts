import { describe, expect, it } from 'vitest';
import { PRICE_SEGMENTS } from '../../shared/money/priceSegments';
import type { OpeningHours, TimeRange } from '../opening-hours/openingHours';
import type { FacetId } from '../tags/facets';
import type { Tag } from '../tags/tagRepository';
import {
  EMPTY_SELECTION,
  filterButtonLabel,
  fitOf,
  isFilterActive,
  pageFilterKey,
  resolvePageFilter,
  splitByFit,
  type FilterSelection,
  type Fit,
} from './facetFilter';

function makeTag(id: string, facet: FacetId, categoryIds: string[]): Tag {
  return { id, name: `Tên ${id}`, facet, position: 1, categoryIds, createdAt: '2026-01-01' };
}

const TAGS = [
  makeTag('full', 'purpose', ['food']),
  makeTag('date', 'purpose', ['food', 'drink']),
  makeTag('work', 'purpose', ['drink']),
  makeTag('chill', 'vibe', ['food', 'drink']),
  makeTag('wifi', 'amenity', ['food', 'drink']),
  makeTag('socket', 'amenity', ['drink']),
  makeTag('rice', 'dish', ['food']),
  makeTag('noodle', 'dish', ['food']),
];

const STUDENT = PRICE_SEGMENTS.find(({ id }) => id === 'student') ?? null;
/** Thứ Hai 28/12/2026. */
const MONDAY_NOON = new Date(2026, 11, 28, 12, 0);

type TestPlace = Parameters<typeof fitOf>[0];

function makePlace(overrides: Partial<TestPlace> = {}): TestPlace {
  return {
    tagIds: [],
    categoryIds: ['food'],
    priceMinVnd: null,
    priceMaxVnd: null,
    openingHours: null,
    ...overrides,
  };
}

/** Mức khớp của quán khi lọc theo `selection`, ở trang không có nhóm. */
function fitWith(
  selection: Partial<FilterSelection>,
  place: Partial<TestPlace>,
  now: Date = MONDAY_NOON,
): Fit {
  const filter = resolvePageFilter({ ...EMPTY_SELECTION, ...selection }, TAGS, null);
  return fitOf(makePlace(place), filter, now);
}

/** Quán mở đúng một khung vào thứ Hai, các ngày khác nghỉ. */
function openOnMonday(range: TimeRange): OpeningHours {
  return { mon: [range], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] };
}

describe('fitOf', () => {
  it('L1. không lọc gì thì mọi quán đều khớp', () => {
    expect(fitWith({}, { categoryIds: [] })).toBe('match');
  });

  it('L1. có ít nhất một lựa chọn đang lọc thì khớp', () => {
    expect(fitWith({ tagIds: ['full', 'date'] }, { tagIds: ['date'] })).toBe('match');
  });

  it('L1. đã điền tầng đó mà không có lựa chọn đang lọc thì không khớp', () => {
    expect(fitWith({ tagIds: ['full'] }, { tagIds: ['date'] })).toBe('no');
    expect(fitWith({ tagIds: ['full'] }, { tagIds: ['date'], categoryIds: [] })).toBe('no');
  });

  it('L1. chưa điền tầng đó: chưa rõ, trừ khi nhóm của quán không có lựa chọn đang lọc', () => {
    expect(fitWith({ tagIds: ['full'] }, { categoryIds: [] })).toBe('unclear');
    expect(fitWith({ tagIds: ['full', 'work'] }, { categoryIds: ['food'] })).toBe('unclear');
    expect(fitWith({ tagIds: ['full'] }, { categoryIds: ['drink'] })).toBe('no');
  });

  it('L1. điền ở tầng khác thì vẫn là chưa điền tầng đang lọc', () => {
    expect(fitWith({ tagIds: ['full'] }, { tagIds: ['chill'] })).toBe('unclear');
  });

  it('L2. hai tầng: khớp cả hai, chưa rõ một, sai một', () => {
    const selection = { tagIds: ['date', 'chill'] };
    expect(fitWith(selection, { tagIds: ['date', 'chill'] })).toBe('match');
    expect(fitWith(selection, { tagIds: ['date'] })).toBe('unclear');
    expect(fitWith(selection, { tagIds: ['full', 'chill'] })).toBe('no');
    expect(fitWith({ tagIds: ['full', 'chill'] }, { tagIds: ['date'] })).toBe('no');
  });

  it('L3. Tiện ích phải có đủ mọi lựa chọn đang lọc', () => {
    const both = { tagIds: ['wifi', 'socket'] };
    expect(fitWith(both, { tagIds: ['wifi'], categoryIds: ['drink'] })).toBe('no');
    expect(fitWith(both, { tagIds: ['socket', 'wifi'], categoryIds: ['drink'] })).toBe('match');
    expect(fitWith(both, { categoryIds: ['drink'] })).toBe('unclear');
    expect(fitWith(both, { categoryIds: ['food'] })).toBe('no');
    expect(fitWith({ tagIds: ['socket'] }, { categoryIds: ['food'] })).toBe('no');
  });

  it('L4. lọc "Cơm": quán nước không khớp, quán ăn chưa điền và quán chưa có nhóm là chưa rõ', () => {
    const rice = { tagIds: ['rice'] };
    expect(fitWith(rice, { categoryIds: ['drink'] })).toBe('no');
    expect(fitWith(rice, { categoryIds: ['food'] })).toBe('unclear');
    expect(fitWith(rice, { categoryIds: ['food', 'drink'] })).toBe('unclear');
    expect(fitWith(rice, { categoryIds: [] })).toBe('unclear');
  });

  it('L5. Giá: chạm mức đang lọc, ngoài mức, chưa ghi giá', () => {
    const cheap = { priceSegment: STUDENT };
    expect(fitWith(cheap, { priceMinVnd: 30_000, priceMaxVnd: 45_000 })).toBe('match');
    expect(fitWith(cheap, { priceMinVnd: 300_000 })).toBe('no');
    expect(fitWith(cheap, { priceMaxVnd: 40_000 })).toBe('match');
    expect(fitWith(cheap, {})).toBe('unclear');
  });

  it('L5. Đang mở: đúng lúc mở là khớp, đúng lúc đóng là không khớp, chưa ghi giờ là chưa rõ', () => {
    const openNow = { isOpenNow: true };
    const place = { openingHours: openOnMonday({ open: '08:00', close: '22:00' }) };
    expect(fitWith(openNow, place, new Date(2026, 11, 28, 7, 59))).toBe('no');
    expect(fitWith(openNow, place, new Date(2026, 11, 28, 8, 0))).toBe('match');
    expect(fitWith(openNow, place, new Date(2026, 11, 28, 21, 59))).toBe('match');
    expect(fitWith(openNow, place, new Date(2026, 11, 28, 22, 0))).toBe('no');
    expect(fitWith(openNow, {})).toBe('unclear');
  });
});

describe('splitByFit', () => {
  it('L1. tách hai danh sách và giữ thứ tự', () => {
    const filter = resolvePageFilter({ ...EMPTY_SELECTION, tagIds: ['full'] }, TAGS, null);
    const places = [
      { ...makePlace(), id: 'chưa điền 1' },
      { ...makePlace({ tagIds: ['full'] }), id: 'khớp 1' },
      { ...makePlace({ tagIds: ['date'] }), id: 'không khớp' },
      { ...makePlace(), id: 'chưa điền 2' },
      { ...makePlace({ tagIds: ['full', 'date'] }), id: 'khớp 2' },
    ];
    const { matching, unclear } = splitByFit(places, filter, MONDAY_NOON);
    expect(matching.map(({ id }) => id)).toEqual(['khớp 1', 'khớp 2']);
    expect(unclear.map(({ id }) => id)).toEqual(['chưa điền 1', 'chưa điền 2']);
  });
});

describe('resolvePageFilter', () => {
  /** Id các lựa chọn áp dụng cho trang. */
  function appliedIds(tagIds: string[], categoryId: string | null): string[] {
    const filter = resolvePageFilter({ ...EMPTY_SELECTION, tagIds }, TAGS, categoryId);
    return filter.facets.flatMap((facet) => facet.wanted.map((tag) => tag.id));
  }

  it('L6. trang của một nhóm bỏ lựa chọn không hiện ở nhóm đó', () => {
    expect(appliedIds(['rice', 'date', 'work'], 'drink')).toEqual(['date', 'work']);
    expect(appliedIds(['rice'], 'drink')).toEqual([]);
  });

  it('L6. trang không có nhóm giữ hết', () => {
    expect(appliedIds(['rice', 'date', 'work'], null)).toEqual(['date', 'work', 'rice']);
  });

  it('L6. lựa chọn đã bị xoá thì hết hiệu lực', () => {
    const filter = resolvePageFilter({ ...EMPTY_SELECTION, tagIds: ['deleted'] }, TAGS, null);
    expect(isFilterActive(filter)).toBe(false);
  });

  it('L6. Giá và Đang mở áp dụng ở mọi trang', () => {
    const priced = resolvePageFilter({ ...EMPTY_SELECTION, priceSegment: STUDENT }, TAGS, 'drink');
    const open = resolvePageFilter({ ...EMPTY_SELECTION, isOpenNow: true }, [], 'drink');
    expect([isFilterActive(priced), isFilterActive(open)]).toEqual([true, true]);
    expect(isFilterActive(resolvePageFilter(EMPTY_SELECTION, TAGS, null))).toBe(false);
  });
});

describe('pageFilterKey', () => {
  /** Khoá của trang nhóm `categoryId` với `selection`. */
  function keyOf(selection: Partial<FilterSelection>, categoryId: string | null = null): string {
    return pageFilterKey(resolvePageFilter({ ...EMPTY_SELECTION, ...selection }, TAGS, categoryId));
  }

  it('L7. không phụ thuộc thứ tự bấm, và chỉ tính phần áp dụng', () => {
    expect(keyOf({ tagIds: ['rice', 'date'] })).toBe(keyOf({ tagIds: ['date', 'rice'] }));
    expect(keyOf({ tagIds: ['rice'] }, 'drink')).toBe(keyOf({}, 'drink'));
  });

  it('L7. đổi bất kỳ phần nào thì khoá đổi', () => {
    const keys = [
      keyOf({}),
      keyOf({ tagIds: ['date'] }),
      keyOf({ tagIds: ['date', 'rice'] }),
      keyOf({ priceSegment: STUDENT }),
      keyOf({ isOpenNow: true }),
      keyOf({ priceSegment: STUDENT, isOpenNow: true }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('filterButtonLabel', () => {
  it('L7. chưa chọn, chọn một, chọn nhiều', () => {
    expect(filterButtonLabel('Mục đích', [])).toBe('Mục đích');
    expect(filterButtonLabel('Mục đích', ['Ăn no'])).toBe('Ăn no');
    expect(filterButtonLabel('Mục đích', ['Ăn no', 'Hẹn hò'])).toBe('Mục đích · 2');
  });
});
