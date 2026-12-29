import { describe, expect, it } from 'vitest';
import type { Place } from '../places/types';
import { canSharePlace, placeListShareText, placeShareText, sharedPlaces } from './placeShareText';

const LINK_WITH_REF =
  'https://www.google.com/maps/place/Ph%E1%BB%9F/@10.77,106.69,17z/data=!4m6!3m5!1s0x1:0x7b!8m2!3d10.77!4d106.69';

function makePlace(overrides: Partial<Place> = {}): Place {
  return {
    id: 'p1',
    userId: 'u1',
    name: 'Phở Thìn',
    address: '13 Lò Đúc',
    latitude: 10.77,
    longitude: 106.69,
    googleMapsUrl: LINK_WITH_REF,
    googlePlaceRef: '0x1:0x7b',
    rating: null,
    priceMinVnd: 50000,
    priceMaxVnd: 90000,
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
    ...overrides,
  };
}

describe('placeShareText', () => {
  it('S1. đủ phần: tên, địa chỉ, giá, link ngắn', () => {
    expect(placeShareText(makePlace())).toBe(
      'Phở Thìn\n13 Lò Đúc\nGiá: 50.000 ₫ – 90.000 ₫\nhttps://maps.google.com/?cid=123',
    );
  });

  it('S1. thiếu địa chỉ hoặc giá thì bỏ dòng đó', () => {
    const place = makePlace({ address: null, priceMinVnd: null, priceMaxVnd: null });

    expect(placeShareText(place)).toBe('Phở Thìn\nhttps://maps.google.com/?cid=123');
  });

  it('S1. chỉ có giá thấp nhất', () => {
    expect(placeShareText(makePlace({ priceMaxVnd: null }))).toContain('\nGiá: Từ 50.000 ₫\n');
  });

  it('S2. link đã lưu không có mã thì dùng chính link đó, dù cột mã còn mã cũ', () => {
    const place = makePlace({ googleMapsUrl: 'https://maps.app.goo.gl/AbCd123' });

    expect(placeShareText(place)).toMatch(/\nhttps:\/\/maps\.app\.goo\.gl\/AbCd123$/);
  });

  it('S2. không có link thì dùng vị trí', () => {
    expect(placeShareText(makePlace({ googleMapsUrl: null }))).toMatch(
      /\nhttps:\/\/www\.google\.com\/maps\/search\/\?api=1&query=10\.77,106\.69$/,
    );
  });

  it('S2. quán chưa có vị trí mà có link thì vẫn có link; không có gì thì không có link', () => {
    const noLocation = { latitude: null, longitude: null };

    expect(placeShareText(makePlace(noLocation))).toContain('https://maps.google.com/?cid=123');
    expect(placeShareText(makePlace({ ...noLocation, googleMapsUrl: null }))).not.toContain('http');
  });

  it('S3. ghi chú, sao, trạng thái, câu chuyện không có trong tin', () => {
    const plain = placeShareText(makePlace());
    const withPrivateParts = makePlace({
      notes: 'ghi chú riêng',
      rating: 4,
      status: 'visited',
      story: 'câu chuyện riêng',
    });

    expect(placeShareText(withPrivateParts)).toBe(plain);
  });

  it('S4. xuống dòng trong tên và địa chỉ đổi thành dấu cách', () => {
    const place = makePlace({ name: 'Phở\nThìn', address: '13 Lò Đúc\r\nHà Nội' });

    expect(placeShareText(place)).toMatch(/^Phở Thìn\n13 Lò Đúc Hà Nội\n/);
  });
});

describe('placeListShareText', () => {
  const places = [1, 2, 3].map((n) =>
    makePlace({ name: `Quán ${n}`, address: null, priceMinVnd: null, priceMaxVnd: null }),
  );

  it('S4. nhiều quán: dòng đầu, số, mỗi quán cách nhau một dòng trống', () => {
    expect(placeListShareText(places.slice(0, 2))).toBe(
      [
        'Đi quán nào? Trả lời bằng số nhé.',
        '1. Quán 1\nhttps://maps.google.com/?cid=123',
        '2. Quán 2\nhttps://maps.google.com/?cid=123',
      ].join('\n\n'),
    );
  });

  it('S4. một quán thì như tin một quán', () => {
    expect(placeListShareText([makePlace()])).toBe(placeShareText(makePlace()));
  });

  it('S4. quán chờ duyệt bị bỏ và số không bị hụt', () => {
    const [first, second, third] = places as [Place, Place, Place];
    const text = placeListShareText(
      sharedPlaces([first, { ...second, reviewStatus: 'pending' }, third]),
    );

    expect(text).toContain('\n\n2. Quán 3\n');
    expect(text).not.toContain('Quán 2');
  });
});

describe('sharedPlaces', () => {
  it('S4. 12 quán thì lấy 10 quán đầu', () => {
    const places = Array.from({ length: 12 }, (_, index) => makePlace({ id: `p${index}` }));

    expect(sharedPlaces(places).map((place) => place.id)).toEqual(
      Array.from({ length: 10 }, (_, index) => `p${index}`),
    );
  });

  it('S4. quán chờ duyệt, bị từ chối, đã xoá đều không gửi được', () => {
    expect(
      sharedPlaces([
        makePlace({ reviewStatus: 'pending' }),
        makePlace({ reviewStatus: 'rejected' }),
        makePlace({ deletedAt: '2026-12-01T00:00:00.000Z' }),
      ]),
    ).toEqual([]);
    expect(canSharePlace(makePlace())).toBe(true);
  });
});
