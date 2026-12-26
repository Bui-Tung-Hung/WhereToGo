import { describe, expect, it } from 'vitest';
import { haversineMeters, type LatLng } from './distance';
import { hexAreaOutline, hexLayerOf, hexLayerReachKm } from './hexLayers';

const BEN_THANH: LatLng = { latitude: 10.7725, longitude: 106.698 };
const VINH: LatLng = { latitude: 18.6796, longitude: 105.6813 };
const METERS_PER_DEGREE = 111_195;

/** Điểm cách `origin` một đoạn `meters` theo hướng `bearing` (độ, 0 = bắc, 90 = đông). */
function move(origin: LatLng, meters: number, bearing: number): LatLng {
  const radians = (bearing * Math.PI) / 180;
  const cosLat = Math.cos((origin.latitude * Math.PI) / 180);
  return {
    latitude: origin.latitude + (meters * Math.cos(radians)) / METERS_PER_DEGREE,
    longitude: origin.longitude + (meters * Math.sin(radians)) / (METERS_PER_DEGREE * cosLat),
  };
}

/** Lớp của 36 điểm cách đều `meters` quanh `BEN_THANH`. */
function layersAround(meters: number): number[] {
  return Array.from({ length: 36 }, (_, index) =>
    hexLayerOf(BEN_THANH, move(BEN_THANH, meters, index * 10)),
  );
}

describe('hexLayerOf', () => {
  it('X1: trùng tâm là lớp 1', () => {
    expect(hexLayerOf(BEN_THANH, BEN_THANH)).toBe(1);
  });

  it('X2: cách 2,59 km về mọi hướng vẫn là lớp 1', () => {
    expect(layersAround(2590).every((layer) => layer === 1)).toBe(true);
  });

  it('X3: cách 3,01 km về mọi hướng là lớp 2', () => {
    expect(layersAround(3010).every((layer) => layer === 2)).toBe(true);
  });

  it('X4: đỉnh hướng bắc nên 2,9 km về bắc là lớp 1, về đông là lớp 2', () => {
    expect(hexLayerOf(BEN_THANH, move(BEN_THANH, 2900, 0))).toBe(1);
    expect(hexLayerOf(BEN_THANH, move(BEN_THANH, 2900, 90))).toBe(2);
  });

  it('X5: 5,9 km không quá lớp 2; 8 km ít nhất là lớp 3', () => {
    expect(Math.max(...layersAround(5900))).toBeLessThanOrEqual(2);
    expect(Math.min(...layersAround(8000))).toBeGreaterThanOrEqual(3);
  });

  it('X6: từ Vinh tới Bến Thành trong khoảng 150–250 lớp', () => {
    const layer = hexLayerOf(VINH, BEN_THANH);
    expect(layer).toBeGreaterThanOrEqual(150);
    expect(layer).toBeLessThanOrEqual(250);
  });
});

describe('hexLayerReachKm', () => {
  it('X7: lớp 1 tới 4 với tới 3, 8, 13, 18 km', () => {
    expect([1, 2, 3, 4].map(hexLayerReachKm)).toEqual([3, 8, 13, 18]);
  });
});

describe('hexAreaOutline', () => {
  it('H1: lớp 1 là 6 đỉnh cách tâm 3.000 m', () => {
    const outline = hexAreaOutline(BEN_THANH, 1);
    expect(outline).toHaveLength(6);
    for (const vertex of outline) {
      expect(Math.abs(haversineMeters(BEN_THANH, vertex) - 3000)).toBeLessThan(30);
    }
  });

  it('H2: lớp 2 có 18 đỉnh, lớp 3 có 30 đỉnh, không đỉnh nào trùng nhau', () => {
    for (const [layer, count] of [
      [2, 18],
      [3, 30],
    ] as const) {
      const keys = hexAreaOutline(BEN_THANH, layer).map(
        ({ latitude, longitude }) => `${latitude.toFixed(6)},${longitude.toFixed(6)}`,
      );
      expect(keys).toHaveLength(count);
      expect(new Set(keys).size).toBe(count);
    }
  });

  it('H3: đỉnh xa nhất làm tròn km thì bằng số km ghi trên thanh khu vực', () => {
    for (const layer of [1, 2, 3, 4]) {
      const farthest = Math.max(
        ...hexAreaOutline(BEN_THANH, layer).map((vertex) => haversineMeters(BEN_THANH, vertex)),
      );
      expect(Math.round(farthest / 1000)).toBe(hexLayerReachKm(layer));
    }
  });

  it('H4: bên trong mỗi cạnh là lớp đó, bên ngoài là lớp kế tiếp', () => {
    for (const layer of [1, 2, 3, 4]) {
      const outline = hexAreaOutline(BEN_THANH, layer);
      outline.forEach((start, index) => {
        const end = outline[(index + 1) % outline.length] ?? start;
        const middle: LatLng = {
          latitude: (start.latitude + end.latitude) / 2,
          longitude: (start.longitude + end.longitude) / 2,
        };
        // Đi ngược chiều kim đồng hồ thì phía ngoài nằm bên phải, tức hướng cạnh cộng 90 độ.
        const cosLat = Math.cos((BEN_THANH.latitude * Math.PI) / 180);
        const bearing =
          (Math.atan2((end.longitude - start.longitude) * cosLat, end.latitude - start.latitude) *
            180) /
          Math.PI;
        expect(hexLayerOf(BEN_THANH, move(middle, 50, bearing - 90))).toBe(layer);
        expect(hexLayerOf(BEN_THANH, move(middle, 50, bearing + 90))).toBe(layer + 1);
      });
    }
  });
});
