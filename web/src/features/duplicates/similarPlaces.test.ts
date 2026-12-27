import { describe, expect, it } from 'vitest';
import type { PlaceWithRelations } from '../places/types';
import { findSimilarPlaces, type PlaceCandidate } from './similarPlaces';

const ORIGIN = { latitude: 10.7725, longitude: 106.698 };
/** Một độ vĩ dài chừng này mét, theo bán kính trung bình Trái Đất. */
const METERS_PER_DEGREE = 111_195.08;

/** Toạ độ cách `ORIGIN` đúng số mét này về phía bắc. */
function north(meters: number): { latitude: number; longitude: number } {
  return { ...ORIGIN, latitude: ORIGIN.latitude + meters / METERS_PER_DEGREE };
}

/** Link quán có mã Google kết thúc bằng `cid` (hệ 16). */
function linkOf(cid: string): string {
  return `https://www.google.com/maps/place/Quan/data=!4m2!3m1!1s0x31752f:0x${cid}`;
}

function makePlace(id: string, overrides: Partial<PlaceWithRelations> = {}): PlaceWithRelations {
  return {
    id,
    name: 'Quán khác hẳn',
    googleMapsUrl: null,
    reviewStatus: 'approved',
    ...ORIGIN,
    ...overrides,
  } as PlaceWithRelations;
}

function makeCandidate(overrides: Partial<PlaceCandidate> = {}): PlaceCandidate {
  return { id: 'moi', name: 'Quán đang thêm', googleMapsUrl: null, ...ORIGIN, ...overrides };
}

function idsOf(candidate: PlaceCandidate, places: readonly PlaceWithRelations[]): string[] {
  return findSimilarPlaces(candidate, places).map((place) => place.id);
}

describe('findSimilarPlaces', () => {
  it('D1. cùng mã Google thì giống, dù khác tên và cách 5 km', () => {
    const candidate = makeCandidate({ googleMapsUrl: linkOf('ab12') });
    const place = makePlace('a', { googleMapsUrl: linkOf('ab12'), ...north(5000) });
    expect(idsOf(candidate, [place])).toEqual(['a']);
  });

  it('D1. cùng mã Google nhưng ghi theo kiểu khác', () => {
    const candidate = makeCandidate({ googleMapsUrl: 'https://maps.google.com/?cid=43794' });
    expect(idsOf(candidate, [makePlace('a', { googleMapsUrl: linkOf('ab12') })])).toEqual(['a']);
  });

  it.each([
    ['OM Nướng', 'OM Nướng - Ba Son'],
    ['cafe trứng 3T', 'Cà Phê Trứng 3T'],
    ['Coffee trứng 3T', 'Cà Phê Trứng 3T'],
    ['Quán Xuyên Việt', 'Xuyên Việt Quán'],
  ])('D2. "%s" và "%s" cách 50 m thì giống', (first, second) => {
    const place = makePlace('a', { name: second, ...north(50) });
    expect(idsOf(makeCandidate({ name: first }), [place])).toEqual(['a']);
    const swapped = makePlace('a', { name: first, ...north(50) });
    expect(idsOf(makeCandidate({ name: second }), [swapped])).toEqual(['a']);
  });

  it('D2. "Quán cơm gà" và "Quán cơm tấm" cách 10 m thì không giống', () => {
    const place = makePlace('a', { name: 'Quán cơm tấm', ...north(10) });
    expect(idsOf(makeCandidate({ name: 'Quán cơm gà' }), [place])).toEqual([]);
  });

  it('D3. ranh giới 200 m', () => {
    const candidate = makeCandidate({ name: 'OM Nướng' });
    const near = makePlace('gan', { name: 'OM Nướng', ...north(199) });
    const far = makePlace('xa', { name: 'OM Nướng', ...north(201) });
    expect(idsOf(candidate, [near, far])).toEqual(['gan']);
  });

  it('D4. một bên chưa có vị trí thì tên phải giống hệt và có từ 2 từ', () => {
    const noLocation = { latitude: null, longitude: null };
    const places = [
      makePlace('giong-het', { name: 'om nuong', ...noLocation }),
      makePlace('gan-giong', { name: 'OM Nướng - Ba Son', ...noLocation }),
    ];
    expect(idsOf(makeCandidate({ name: 'OM Nướng' }), places)).toEqual(['giong-het']);
    expect(idsOf(makeCandidate({ name: 'OM Nướng', ...noLocation }), places)).toEqual([
      'giong-het',
    ]);

    const oneWord = makePlace('mot-tu', { name: 'Phở', ...noLocation });
    expect(idsOf(makeCandidate({ name: 'Phở' }), [oneWord])).toEqual([]);
  });

  it('D5. bỏ chính nó và quán bị từ chối, giữ quán đang chờ duyệt', () => {
    const name = 'OM Nướng';
    const places = [
      makePlace('moi', { name }),
      makePlace('bi-tu-choi', { name, reviewStatus: 'rejected' }),
      makePlace('cho-duyet', { name, reviewStatus: 'pending' }),
    ];
    expect(idsOf(makeCandidate({ name }), places)).toEqual(['cho-duyet']);
  });

  it('D5. tối đa 3 quán, cùng mã Google đứng trước rồi tới gần nhất', () => {
    const name = 'OM Nướng';
    const places = [
      makePlace('cach-150', { name, ...north(150) }),
      makePlace('thieu-vi-tri', { name, latitude: null, longitude: null }),
      makePlace('cach-100', { name, ...north(100) }),
      makePlace('cung-ma', { googleMapsUrl: linkOf('ab12'), ...north(5000) }),
      makePlace('cach-20', { name, ...north(20) }),
    ];
    const candidate = makeCandidate({ name, googleMapsUrl: linkOf('ab12') });
    expect(idsOf(candidate, places)).toEqual(['cung-ma', 'cach-20', 'cach-100']);
    expect(idsOf(candidate, places.slice(0, 2))).toEqual(['cach-150', 'thieu-vi-tri']);
  });

  it('D5. tên trống và không có mã thì không giống quán nào', () => {
    const places = [makePlace('a', { name: '' }), makePlace('b')];
    expect(idsOf(makeCandidate({ name: '  ' }), places)).toEqual([]);
  });
});
