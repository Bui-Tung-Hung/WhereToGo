import { describe, expect, it } from 'vitest';
import { averagePoint, formatDistance, haversineMeters } from './distance';

describe('haversineMeters', () => {
  it('Hà Nội → TP.HCM khoảng 1137 km (sai số ±1%)', () => {
    const hanoi = { latitude: 21.0285, longitude: 105.8542 };
    const hoChiMinh = { latitude: 10.8231, longitude: 106.6297 };

    const km = haversineMeters(hanoi, hoChiMinh) / 1000;

    expect(km).toBeGreaterThan(1137 * 0.99);
    expect(km).toBeLessThan(1137 * 1.01);
  });
});

describe('averagePoint', () => {
  const district1 = { latitude: 10.7725, longitude: 106.698 };
  const thuDuc = { latitude: 10.85, longitude: 106.77 };

  it('A1: hai điểm thì ra đúng chính giữa', () => {
    const middle = averagePoint([district1, thuDuc]);

    expect(middle.latitude).toBeCloseTo(10.81125, 6);
    expect(middle.longitude).toBeCloseTo(106.734, 6);
  });

  it('A2: bốn người gần nhau, một người ở xa thì nghiêng về bốn người', () => {
    const middle = averagePoint([district1, district1, district1, district1, thuDuc]);

    const toGroup = haversineMeters(middle, district1);
    const toFarPerson = haversineMeters(middle, thuDuc);
    expect(toFarPerson / toGroup).toBeCloseTo(4, 1);
  });

  it('A3: không có điểm nào thì ném lỗi', () => {
    expect(() => averagePoint([])).toThrow(RangeError);
  });
});

describe('formatDistance', () => {
  it('dưới 1000 m làm tròn tới 10 m gần nhất', () => {
    expect(formatDistance(349)).toBe('350 m');
  });

  it('từ 1000 m trở lên hiển thị theo km với dấu phẩy', () => {
    expect(formatDistance(1234)).toBe('1,2 km');
  });
});
