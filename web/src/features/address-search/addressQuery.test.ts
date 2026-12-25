import { describe, expect, it } from 'vitest';
import { simplifyAddress } from './addressQuery';

describe('simplifyAddress', () => {
  it.each([
    [
      'Q1: bỏ phường, quận, tên nước',
      '260 Đ. Pasteur, Phường Võ Thị Sáu, Quận 3, Hồ Chí Minh, Việt Nam',
      '260 Đ. Pasteur, Hồ Chí Minh',
    ],
    ['Q2: không có tên nước', '13 Lò Đúc, Phạm Đình Hổ, Hai Bà Trưng, Hà Nội', '13 Lò Đúc, Hà Nội'],
    [
      'Q3: mã bưu chính sau tên thành phố',
      '1 Lê Lợi, Bến Thành, Hồ Chí Minh 700000, Việt Nam',
      '1 Lê Lợi, Hồ Chí Minh',
    ],
    ['Q3: mã bưu chính đứng riêng', '1 Lê Lợi, Huế, 530000, Vietnam', '1 Lê Lợi, Huế'],
    ['Q4: một đoạn', 'Chợ Bến Thành', 'Chợ Bến Thành'],
    ['Q4: chuỗi rỗng', '', ''],
    ['Q4: chỉ có dấu phẩy và khoảng trắng', ' , ', ''],
    [
      'Q5: tên đường có số',
      '12 Đường 3 Tháng 2, Quận 10, Hồ Chí Minh',
      '12 Đường 3 Tháng 2, Hồ Chí Minh',
    ],
  ])('%s', (_name, address, expected) => {
    expect(simplifyAddress(address)).toBe(expected);
  });
});
