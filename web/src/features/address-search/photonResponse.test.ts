import { describe, expect, it } from 'vitest';
import { AppError } from '../../lib/errors';
import { toAddressResults } from './photonResponse';

/** Một kết quả của Photon ở Việt Nam; `properties` ghi đè hoặc thêm trường. */
function feature(properties: Record<string, unknown>, coordinates = [105.856, 21.017]): unknown {
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates },
    properties: { countrycode: 'VN', country: 'Việt Nam', ...properties },
  };
}

function labelsOf(...features: unknown[]): string[] {
  return toAddressResults({ features }).map((result) => result.label);
}

describe('toAddressResults', () => {
  it('ghép nhãn theo thứ tự số nhà, đường, phường, thành phố (H1)', () => {
    const results = toAddressResults({
      features: [
        feature({
          housenumber: '13',
          street: 'Phố Lò Đúc',
          district: 'Hai Bà Trưng',
          city: 'Hà Nội',
          postcode: '11626',
        }),
      ],
    });
    expect(results).toEqual([
      {
        label: '13, Phố Lò Đúc, Hai Bà Trưng, Hà Nội',
        shortLabel: '13, Phố Lò Đúc',
        latitude: 21.017,
        longitude: 105.856,
      },
    ]);
  });

  it('kết quả có tên thì tên đứng đầu và là tên ngắn', () => {
    const [result] = toAddressResults({
      features: [
        feature({ name: 'Chợ Bến Thành', street: 'Lê Lợi', city: 'Nha Trang', state: 'Khánh Hòa' }),
      ],
    });
    expect(result?.label).toBe('Chợ Bến Thành, Lê Lợi, Nha Trang, Khánh Hòa');
    expect(result?.shortLabel).toBe('Chợ Bến Thành');
  });

  it('ngoài thành phố thì lấy tên xã', () => {
    expect(
      labelsOf(feature({ name: 'Quốc lộ 7', county: 'Xã Đô Lương', state: 'Nghệ An' })),
    ).toEqual(['Quốc lộ 7, Xã Đô Lương, Nghệ An']);
  });

  it('không lặp chữ khi tên trùng thành phố (H2)', () => {
    expect(labelsOf(feature({ name: 'Hà Nội', city: 'Hà Nội', state: 'Hà nội' }))).toEqual([
      'Hà Nội',
    ]);
  });

  it('ba kết quả cùng nhãn chỉ còn kết quả đầu (H2)', () => {
    const street = { name: 'Đường Nguyễn Văn Linh', district: 'Hải Châu', city: 'Đà Nẵng' };
    const results = toAddressResults({
      features: [
        feature(street, [108.2196, 16.0609]),
        feature(street, [108.2137, 16.0603]),
        feature(street, [108.2047, 16.0582]),
      ],
    });
    expect(results).toHaveLength(1);
    expect(results[0]?.longitude).toBe(108.2196);
  });

  it('bỏ kết quả ở nước khác và kết quả không có tên nào (H2)', () => {
    expect(
      labelsOf(
        feature({ name: 'Vientiane', countrycode: 'LA' }),
        feature({ name: 'Vô danh', countrycode: undefined }),
        feature({}),
        feature({ name: 'Vinh' }),
      ),
    ).toEqual(['Vinh']);
  });

  it('trả tối đa 5 kết quả, không có gì thì trả danh sách rỗng', () => {
    const many = Array.from({ length: 8 }, (_, index) => feature({ name: `Ngõ ${index}` }));
    expect(labelsOf(...many)).toHaveLength(5);
    expect(labelsOf()).toEqual([]);
  });

  it.each([
    ['không phải đối tượng', 'lỗi'],
    ['thiếu features', {}],
    ['thiếu toạ độ', { features: [{ geometry: {}, properties: { countrycode: 'VN' } }] }],
    ['toạ độ sai kiểu', { features: [feature({ name: 'Vinh' }, ['a', 'b'] as never)] }],
    ['tên sai kiểu', { features: [feature({ name: 5 })] }],
  ])('báo lỗi có kiểm soát khi %s (H3)', (_name, json) => {
    expect(() => toAddressResults(json)).toThrow(AppError);
  });
});
