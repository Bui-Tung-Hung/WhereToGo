import type { LatLng } from '../../shared/geo/distance';
import { hexAreaOutline } from '../../shared/geo/hexLayers';
import type { ResolvedScope } from '../place-scope/placeScope';

/** Góc tây nam và đông bắc của một khung, theo thứ tự [kinh độ, vĩ độ] của MapLibre. */
export type MapBounds = [southWest: [number, number], northEast: [number, number]];

/** Chỗ bản đồ cần dời tới, kèm khoảng chừa quanh mép; đưa thẳng vào `fitBounds`. */
export interface MapFraming {
  bounds: MapBounds;
  options: {
    padding: { top: number; right: number; bottom: number; left: number };
    maxZoom: number;
  };
}

/** Phóng gần nhất tới mức thấy tên đường (P16 PLAN-Y4.md). */
const MAX_ZOOM = 15;

/** Chừa đều bốn phía để viền lục giác nằm giữa màn hình. */
const OUTLINE_PADDING = { top: 32, right: 32, bottom: 32, left: 32 };

/** Đủ để ghim ở mép không bị cắt đầu, không nằm dưới các nút bên phải và dòng ghi nguồn (P34). */
const PIN_PADDING = { top: 64, right: 80, bottom: 72, left: 32 };

/** Khung đất liền Việt Nam, dùng khi chưa có gì khác để đưa vào khung nhìn. */
const VIETNAM_CORNERS: readonly LatLng[] = [
  { latitude: 8.4, longitude: 102.1 },
  { latitude: 23.4, longitude: 109.5 },
];

/**
 * Các điểm phải nằm trong khung nhìn khi app tự dời bản đồ (P16).
 *
 * @param scope - Khu vực đang hiện trên bản đồ.
 * @param pins - Vị trí các ghim quán.
 * @param people - Vị trí những người trong nhóm.
 */
export function cameraPoints(
  scope: ResolvedScope,
  pins: readonly LatLng[],
  people: readonly LatLng[],
): readonly LatLng[] {
  if (scope.kind === 'near') {
    return [...hexAreaOutline(scope.origin, scope.layer), ...people];
  }
  return scope.kind === 'locating' || pins.length === 0 ? VIETNAM_CORNERS : pins;
}

/** Khung nhỏ nhất chứa mọi điểm; `points` không được rỗng. */
export function toBounds(points: readonly LatLng[]): MapBounds {
  const latitudes = points.map(({ latitude }) => latitude);
  const longitudes = points.map(({ longitude }) => longitude);
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ];
}

/**
 * Khung nhìn khi app tự dời bản đồ (P16, P34).
 *
 * @param scope - Khu vực đang hiện trên bản đồ.
 * @param pins - Vị trí các ghim quán.
 * @param people - Vị trí những người trong nhóm.
 */
export function frameArea(
  scope: ResolvedScope,
  pins: readonly LatLng[],
  people: readonly LatLng[],
): MapFraming {
  const isOutlineOnly = scope.kind === 'near' && people.length === 0;
  return {
    bounds: toBounds(cameraPoints(scope, pins, people)),
    options: { padding: isOutlineOnly ? OUTLINE_PADDING : PIN_PADDING, maxZoom: MAX_ZOOM },
  };
}
