import { describe, expect, it } from 'vitest';
import { suggestPlaces } from './placeSuggestions';
import type { PlaceWithRelations } from './types';

const BEN_THANH = { latitude: 10.7725, longitude: 106.698 };

/** Một quán tối thiểu; `overrides` ghi đè từng trường. */
function makePlace(name: string, overrides: Partial<PlaceWithRelations> = {}): PlaceWithRelations {
  return {
    id: name,
    userId: 'user-1',
    name,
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
    interestScore: 0,
    likeCount: 0,
    favoritedAt: null,
    reviewStatus: 'approved',
    reviewNote: null,
    deletedAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    categoryIds: [],
    tagIds: [],
    photos: [],
    visitDates: [],
    ...overrides,
  };
}

/** Tên các quán được gợi ý, theo thứ tự. */
function namesFor(
  places: readonly PlaceWithRelations[],
  query: string,
  origin: typeof BEN_THANH | null = BEN_THANH,
  unclearIds?: ReadonlySet<string>,
): string[] {
  const tagNames = new Map([['tag-1', 'Hẹn hò']]);
  return suggestPlaces(places, query, tagNames, origin, unclearIds).suggestions.map(
    (place) => place.name,
  );
}

describe('suggestPlaces', () => {
  it('xếp theo bốn hạng: đầu tên, đầu một từ, trong tên, chỗ khác (N1)', () => {
    const elsewhere = makePlace('Quán Một', { address: '12 Bún Chả, Hà Nội' });
    const inside = makePlace('Hàng abún');
    const wordStart = makePlace('Quán Bún Bò');
    const nameStart = makePlace('Bún Đậu');
    expect(namesFor([elsewhere, inside, wordStart, nameStart], 'bún')).toEqual([
      'Bún Đậu',
      'Quán Bún Bò',
      'Hàng abún',
      'Quán Một',
    ]);
  });

  it('khớp ở tên nhãn', () => {
    expect(namesFor([makePlace('Cà phê Vườn', { tagIds: ['tag-1'] })], 'hen ho')).toEqual([
      'Cà phê Vườn',
    ]);
  });

  it('gõ không dấu vẫn khớp, gõ hai từ thì phải khớp cả hai (N2)', () => {
    const places = [makePlace('Phở Thìn'), makePlace('Phở Lệ'), makePlace('Chè Thìn')];
    expect(namesFor(places, 'pho thin')).toEqual(['Phở Thìn']);
  });

  it('gợi ý tối đa 6 quán nhưng đếm đủ số quán khớp; chuỗi trắng thì rỗng (N2)', () => {
    const places = Array.from({ length: 9 }, (_, index) => makePlace(`Quán ${index}`));
    const result = suggestPlaces(places, 'quán', new Map(), BEN_THANH);
    expect(result.suggestions).toHaveLength(6);
    expect(result.total).toBe(9);
    expect(suggestPlaces(places, '  ', new Map(), BEN_THANH)).toEqual({
      suggestions: [],
      total: 0,
    });
  });

  it('cùng hạng thì gần đứng trước, chưa có vị trí đứng sau cùng (N3)', () => {
    const unknown = makePlace('Bún A');
    const far = makePlace('Bún B', { latitude: 21.0285, longitude: 105.8542 });
    const near = makePlace('Bún C', { latitude: 10.78, longitude: 106.7 });
    expect(namesFor([unknown, far, near], 'bún')).toEqual(['Bún C', 'Bún B', 'Bún A']);
  });

  it('không có tâm khu vực thì cùng hạng xếp mới cập nhật trước', () => {
    const older = makePlace('Bún A', { latitude: 10.78, longitude: 106.7 });
    const newer = makePlace('Bún B', { updatedAt: '2026-12-01T00:00:00.000Z' });
    expect(namesFor([older, newer], 'bún', null)).toEqual(['Bún B', 'Bún A']);
  });

  it('L13. cùng hạng thì quán khớp đứng trước quán chưa rõ dù xa hơn; hạng tốt hơn vẫn đứng đầu', () => {
    const unclearNear = makePlace('Bún Gần', { latitude: 10.78, longitude: 106.7 });
    const matchingFar = makePlace('Bún Xa', { latitude: 21.0285, longitude: 105.8542 });
    const matchingInside = makePlace('Hàng abún', { latitude: 10.773, longitude: 106.698 });
    expect(
      namesFor(
        [matchingInside, unclearNear, matchingFar],
        'bún',
        BEN_THANH,
        new Set([unclearNear.id]),
      ),
    ).toEqual(['Bún Xa', 'Bún Gần', 'Hàng abún']);
  });
});
