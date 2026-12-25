import { EARTH_RADIUS_METERS, type LatLng } from './distance';

/** Một vòng khép kín của ranh giới: dãy cặp `[kinh độ, vĩ độ]` theo thứ tự của GeoJSON. */
export type Ring = readonly (readonly [longitude: number, latitude: number])[];

const RADIANS_PER_DEGREE = Math.PI / 180;

/** Các cặp đỉnh liền nhau của một vòng (gồm cả cạnh nối đỉnh cuối về đỉnh đầu). */
function* ringEdges(ring: Ring): Generator<[Ring[number], Ring[number]]> {
  let previous = ring[ring.length - 1];
  for (const current of ring) {
    if (previous) {
      yield [previous, current];
    }
    previous = current;
  }
}

/**
 * `true` nếu `point` nằm trong vùng tạo bởi các vòng. Đếm số cạnh cắt tia đi về hướng đông trên
 * MỌI vòng rồi xét chẵn lẻ, nên lỗ (vòng trong vòng) và đảo (vòng rời) đều đúng.
 */
export function isInsideRings(point: LatLng, rings: readonly Ring[]): boolean {
  const { longitude: x, latitude: y } = point;
  let isInside = false;
  for (const ring of rings) {
    for (const [[x1, y1], [x2, y2]] of ringEdges(ring)) {
      const crossesLatitude = y1 > y !== y2 > y;
      if (crossesLatitude && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) {
        isInside = !isInside;
      }
    }
  }
  return isInside;
}

/** Khoảng cách từ gốc toạ độ tới đoạn thẳng nối `(ax, ay)` với `(bx, by)`. */
function distanceFromOriginToSegment(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const ratio =
    lengthSquared === 0 ? 0 : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / lengthSquared));
  return Math.hypot(ax + ratio * dx, ay + ratio * dy);
}

/**
 * Khoảng cách (mét) từ `point` tới cạnh gần nhất trong các vòng, không phân biệt trong hay ngoài.
 * Tính trên mặt phẳng quanh `point`, sát thực tế trong vài chục km. Không có vòng nào thì trả
 * `Infinity`.
 */
export function distanceToRingsMeters(point: LatLng, rings: readonly Ring[]): number {
  const metersPerLatitude = EARTH_RADIUS_METERS * RADIANS_PER_DEGREE;
  const metersPerLongitude = metersPerLatitude * Math.cos(point.latitude * RADIANS_PER_DEGREE);
  let nearest = Infinity;
  for (const ring of rings) {
    for (const [from, to] of ringEdges(ring)) {
      const distance = distanceFromOriginToSegment(
        (from[0] - point.longitude) * metersPerLongitude,
        (from[1] - point.latitude) * metersPerLatitude,
        (to[0] - point.longitude) * metersPerLongitude,
        (to[1] - point.latitude) * metersPerLatitude,
      );
      nearest = Math.min(nearest, distance);
    }
  }
  return nearest;
}
