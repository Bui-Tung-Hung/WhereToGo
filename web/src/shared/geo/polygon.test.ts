import { describe, expect, it } from 'vitest';
import { distanceToRingsMeters, isInsideRings, type Ring } from './polygon';

/** Hình vuông khép kín có góc dưới trái `(west, south)` và cạnh `size` độ. */
function square(west: number, south: number, size: number): Ring {
  return [
    [west, south],
    [west + size, south],
    [west + size, south + size],
    [west, south + size],
    [west, south],
  ];
}

const MAINLAND = square(106, 10, 1);
const HOLE = square(106.4, 10.4, 0.2);
const ISLAND = square(108, 10, 0.5);

describe('isInsideRings', () => {
  it('G1: phân biệt trong và ngoài một hình vuông', () => {
    expect(isInsideRings({ latitude: 10.2, longitude: 106.2 }, [MAINLAND])).toBe(true);
    expect(isInsideRings({ latitude: 10.2, longitude: 107.2 }, [MAINLAND])).toBe(false);
  });

  it('G2: trong lỗ là ngoài, trên đảo rời là trong', () => {
    const rings = [MAINLAND, HOLE, ISLAND];
    expect(isInsideRings({ latitude: 10.5, longitude: 106.5 }, rings)).toBe(false);
    expect(isInsideRings({ latitude: 10.2, longitude: 108.2 }, rings)).toBe(true);
  });
});

describe('distanceToRingsMeters', () => {
  it('G3: đo đúng khoảng cách tới cạnh gần nhất (sai số dưới 1%)', () => {
    // Cách cạnh phía nam 0,1 độ vĩ, tức khoảng 11,12 km.
    const meters = distanceToRingsMeters({ latitude: 9.9, longitude: 106.5 }, [MAINLAND, ISLAND]);
    expect(Math.abs(meters - 11_119.5)).toBeLessThan(111);
  });

  it('không có vòng nào thì là vô cực', () => {
    expect(distanceToRingsMeters({ latitude: 10, longitude: 106 }, [])).toBe(Infinity);
  });
});
