import { EARTH_RADIUS_METERS, type LatLng } from './distance';

/** Cạnh của mỗi ô lục giác (mét) — user chốt 3 km (P4 PLAN-Y2.md). */
export const HEX_EDGE_METERS = 3000;

const SQRT_3 = Math.sqrt(3);
const METERS_PER_KM = 1000;
const RADIANS_PER_DEGREE = Math.PI / 180;
const METERS_PER_DEGREE = EARTH_RADIUS_METERS * RADIANS_PER_DEGREE;

/** Số cạnh của một ô, cũng là số góc của mỗi vòng ô. */
const HEX_SIDES = 6;
const DEGREES_PER_SIDE = 360 / HEX_SIDES;

/** Điểm trên mặt phẳng quanh một tâm: `x` về đông, `y` về bắc, mét. */
interface PlanePoint {
  x: number;
  y: number;
}

/** Chiếu `point` lên mặt phẳng quanh `origin`: sát thực tế trong vài chục km, xa hơn chỉ gần đúng. */
function toPlane(origin: LatLng, point: LatLng): PlanePoint {
  return {
    x:
      (point.longitude - origin.longitude) *
      METERS_PER_DEGREE *
      Math.cos(origin.latitude * RADIANS_PER_DEGREE),
    y: (point.latitude - origin.latitude) * METERS_PER_DEGREE,
  };
}

/** Ngược của {@link toPlane}. */
function fromPlane(origin: LatLng, { x, y }: PlanePoint): LatLng {
  return {
    latitude: origin.latitude + y / METERS_PER_DEGREE,
    longitude:
      origin.longitude + x / (METERS_PER_DEGREE * Math.cos(origin.latitude * RADIANS_PER_DEGREE)),
  };
}

/** Đi từ `from` một đoạn `meters` theo hướng `degrees` (0 = đông, 90 = bắc). */
function moveOnPlane(from: PlanePoint, meters: number, degrees: number): PlanePoint {
  const radians = degrees * RADIANS_PER_DEGREE;
  return { x: from.x + meters * Math.cos(radians), y: from.y + meters * Math.sin(radians) };
}

/**
 * Số lớp của ô lục giác chứa `point`, với ô lớp 1 đặt tâm đúng tại `origin` và một đỉnh hướng
 * bắc. Lớp 2 là vòng 6 ô bao quanh lớp 1, lớp 3 là vòng 12 ô kế tiếp, cứ thế ra ngoài.
 *
 * Điểm được chiếu lên mặt phẳng quanh `origin` ({@link toPlane}), nên ở rất xa thì số lớp chỉ gần
 * đúng.
 * Toạ độ ô tính theo trục nghiêng (axial) rồi làm tròn theo ba trục (cube) để ra đúng ô gần nhất.
 *
 * @returns Số lớp, từ 1.
 */
export function hexLayerOf(origin: LatLng, point: LatLng): number {
  const { x, y } = toPlane(origin, point);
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

/**
 * Viền ngoài của vùng gồm các lớp từ 1 tới `layer`, để vẽ lên bản đồ (P15 PLAN-Y4.md). Đi một vòng
 * ngược chiều kim đồng hồ; đỉnh đầu không lặp lại ở cuối.
 *
 * Với lớp từ 2 trở lên, đi lần lượt qua các ô của vòng ngoài cùng. Mỗi cạnh nằm ngoài góp vào đỉnh
 * bắt đầu của nó: ô ở góc có 3 cạnh như vậy, ô ở giữa có 2.
 *
 * @returns `12 × (layer − 1) + 6` đỉnh.
 */
export function hexAreaOutline(origin: LatLng, layer: number): LatLng[] {
  const ring = layer - 1;
  const center: PlanePoint = { x: 0, y: 0 };
  const cellSpacing = HEX_EDGE_METERS * SQRT_3;
  const vertices: PlanePoint[] = [];

  for (let side = 0; side < HEX_SIDES; side += 1) {
    const facing = side * DEGREES_PER_SIDE;
    if (ring === 0) {
      vertices.push(moveOnPlane(center, HEX_EDGE_METERS, facing + 30));
      continue;
    }
    const corner = moveOnPlane(center, cellSpacing * ring, facing);
    for (let step = 0; step < ring; step += 1) {
      const cell = moveOnPlane(corner, cellSpacing * step, facing + 120);
      const starts =
        step === 0 ? [facing - 90, facing - 30, facing + 30] : [facing - 30, facing + 30];
      vertices.push(...starts.map((degrees) => moveOnPlane(cell, HEX_EDGE_METERS, degrees)));
    }
  }

  return vertices.map((vertex) => fromPlane(origin, vertex));
}
