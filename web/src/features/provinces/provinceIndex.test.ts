import { describe, expect, it } from 'vitest';
import { findProvince, parseProvinces, sortProvincesForPicker } from './provinceIndex';
import rawProvinces from './provinces.generated.json?raw';

const provinces = parseProvinces(rawProvinces);

function provinceNameAt(latitude: number, longitude: number): string | null {
  return findProvince(provinces, { latitude, longitude })?.name ?? null;
}

describe('dữ liệu tỉnh/thành', () => {
  it('V1: đủ 63 tỉnh, mã không trùng, tên không rỗng', () => {
    expect(provinces).toHaveLength(63);
    expect(new Set(provinces.map((province) => province.code)).size).toBe(63);
    expect(provinces.every((province) => province.name.trim().length > 0)).toBe(true);
  });
});

describe('findProvince', () => {
  it.each([
    // V2: TP. Hồ Chí Minh
    ['Bến Thành', 10.7725, 106.698, 'TP. Hồ Chí Minh'],
    ['Suối Tiên', 10.8662, 106.803, 'TP. Hồ Chí Minh'],
    ['Cần Giờ', 10.411, 106.954, 'TP. Hồ Chí Minh'],
    // V3: các tỉnh quanh TP. Hồ Chí Minh
    ['Dĩ An', 10.9068, 106.7694, 'Bình Dương'],
    ['Biên Hoà', 10.9447, 106.8243, 'Đồng Nai'],
    ['Đức Hoà', 10.885, 106.408, 'Long An'],
    ['Vũng Tàu', 10.346, 107.084, 'Bà Rịa - Vũng Tàu'],
    ['Phú Mỹ', 10.58, 107.06, 'Bà Rịa - Vũng Tàu'],
    // V4: hai bên ranh giới Nghệ An – Hà Tĩnh
    ['Vinh', 18.6796, 105.6813, 'Nghệ An'],
    ['Nghi Xuân', 18.653, 105.76, 'Hà Tĩnh'],
    ['Kỳ Anh', 18.07, 106.29, 'Hà Tĩnh'],
    // V5: quanh Hà Nội
    ['Hồ Gươm', 21.0287, 105.8524, 'Hà Nội'],
    ['Hà Đông', 20.972, 105.777, 'Hà Nội'],
    ['Từ Sơn', 21.117, 105.96, 'Bắc Ninh'],
    ['Văn Giang', 20.937, 105.94, 'Hưng Yên'],
    ['Kỳ Sơn', 20.91, 105.39, 'Hoà Bình'],
    // V6: các đảo
    ['Phú Quốc', 10.217, 103.959, 'Kiên Giang'],
    ['Côn Đảo', 8.686, 106.608, 'Bà Rịa - Vũng Tàu'],
    ['Cát Bà', 20.727, 107.048, 'Hải Phòng'],
    ['Lý Sơn', 15.383, 109.117, 'Quảng Ngãi'],
    ['Hoàng Sa', 16.534, 111.608, 'Đà Nẵng'],
    ['Trường Sa Lớn', 8.6445, 111.9195, 'Khánh Hòa'],
    // V7: đồng bằng sông Cửu Long
    ['Ninh Kiều', 10.034, 105.788, 'Cần Thơ'],
    ['Bình Minh', 10.069, 105.822, 'Vĩnh Long'],
    ['Vị Thanh', 9.784, 105.47, 'Hậu Giang'],
    ['Cao Lãnh', 10.46, 105.633, 'Đồng Tháp'],
    ['Mỹ Tho', 10.36, 106.36, 'Tiền Giang'],
    ['Châu Thành', 10.455, 106.489, 'Long An'],
  ])('%s', (_place, latitude, longitude, expected) => {
    expect(provinceNameAt(latitude, longitude)).toBe(expected);
  });

  it('V8: ngoài khơi gần bờ lấy tỉnh gần nhất, ở nước ngoài là null', () => {
    expect(provinceNameAt(10.25, 107.12)).toBe('Bà Rịa - Vũng Tàu');
    expect(provinceNameAt(13.7563, 100.5018)).toBeNull();
  });
});

describe('sortProvincesForPicker', () => {
  it('5 thành phố trung ương đứng đầu, còn lại theo bảng chữ cái', () => {
    const names = sortProvincesForPicker(provinces).map((province) => province.name);
    expect(names.slice(0, 7)).toEqual([
      'Hà Nội',
      'TP. Hồ Chí Minh',
      'Đà Nẵng',
      'Hải Phòng',
      'Cần Thơ',
      'An Giang',
      'Bà Rịa - Vũng Tàu',
    ]);
    expect(names).toHaveLength(63);
  });
});
