import { EARTH_RADIUS_METERS, type LatLng } from './distance';

/** Cạnh của mỗi ô lục giác (mét) — user chốt 3 km (P4 PLAN-Y2.md). */
export const HEX_EDGE_METERS = 3000;

const SQRT_3 = Math.sqrt(3);
const METERS_PER_KM = 1000;
const RADIANS_PER_DEGREE = Math.PI / 180;

/**
 * Số lớp của ô lục giác chứa `point`, với ô lớp 1 đặt tâm đúng tại `origin` và một đỉnh hướng
 * bắc. Lớp 2 là vòng 6 ô bao quanh lớp 1, lớp 3 là vòng 12 ô kế tiếp, cứ thế ra ngoài.
 *
 * Điểm được chiếu lên mặt phẳng quanh `origin` (`x` về đông, `y` về bắc, mét): sát thực tế trong
 * vài chục km, xa hơn thì số lớp chỉ gần đúng.
 * Toạ độ ô tính theo trục nghiêng (axial) rồi làm tròn theo ba trục (cube) để ra đúng ô gần nhất.
 *
 * @returns Số lớp, từ 1.
 */
export function hexLayerOf(origin: LatLng, point: LatLng): number {
  const metersPerDegree = EARTH_RADIUS_METERS * RADIANS_PER_DEGREE;
  const y = (point.latitude - origin.latitude) * metersPerDegree;
  const x =
    (point.longitude - origin.longitude) *
    metersPerDegree *
    Math.cos(origin.latitude * RADIANS_PER_DEGREE);
  const q = ((SQRT_3 / 3) * x - y / 3) / HEX_EDGE_METERS;
  const r = ((2 / 3) * y) / HEX_EDGE_METERS;
  const s = -q - r;

  let roundedQ = Math.round(q);
  let roundedR = Math.round(r);
  let roundedS = Math.round(s);
  const errorQ = Math.abs(roundedQ - q);
  const errorR = Math.abs(roundedR - r);
  const errorS = Math.abs(roundedS - s);
  // Ba trục phải có tổng bằng 0: trục làm tròn lệch nhiều nhất được tính lại từ hai trục kia.
  if (errorQ > errorR && errorQ > errorS) {
    roundedQ = -roundedR - roundedS;
  } else if (errorR > errorS) {
    roundedR = -roundedQ - roundedS;
  } else {
    roundedS = -roundedQ - roundedR;
  }

  return Math.max(Math.abs(roundedQ), Math.abs(roundedR), Math.abs(roundedS)) + 1;
}

/**
 * Khoảng cách từ tâm tới đỉnh xa nhất của vùng gồm các lớp từ 1 tới `layer`, làm tròn km
 * (3, 8, 13, 18… — P4 PLAN-Y2.md).
 */
export function hexLayerReachKm(layer: number): number {
  const ring = layer - 1;
  return Math.round((HEX_EDGE_METERS * Math.sqrt(3 * ring * ring + 3 * ring + 1)) / METERS_PER_KM);
}
