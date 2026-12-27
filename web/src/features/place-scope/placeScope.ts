import { averagePoint, haversineMeters, type LatLng } from '../../shared/geo/distance';
import { hexLayerOf, hexLayerReachKm } from '../../shared/geo/hexLayers';
import type { Place } from '../places/types';
import { findProvince, type Province } from '../provinces/provinceIndex';

/** Người dùng phải đi xa hơn mức này thì tâm khu vực mới đổi (P15 PLAN-Y2.md). */
const MIN_ORIGIN_MOVE_METERS = 200;

/** Lớp lục giác lúc bắt đầu: ô đầu tiên, cạnh 3 km (P2, P4). */
const FIRST_LAYER = 1;

/** Một người trong nhóm hẹn nhau (P22 PLAN-Y4.md). Chỉ nằm trong bộ nhớ, không lưu, không gửi đi. */
export interface GroupPerson extends LatLng {
  id: string;
  /** Người đang dùng máy; mỗi nhóm có nhiều nhất một, đứng đầu nhóm. */
  isMe: boolean;
  /** Dòng phụ nói vị trí lấy từ đâu, ví dụ địa chỉ đã chọn. */
  label: string;
}

/**
 * Tâm khu vực: vị trí của tôi, một địa chỉ đã chọn, cả một tỉnh/thành (P1), hoặc điểm giữa của một
 * nhóm (P25 PLAN-Y4.md).
 */
export type ScopeCenter =
  | { kind: 'me' }
  /** `people` có ít nhất một người. */
  | { kind: 'group'; people: readonly GroupPerson[] }
  | { kind: 'spot'; label: string; latitude: number; longitude: number }
  | { kind: 'province'; code: string; name: string };

/** Độ rộng: các lớp lục giác quanh tâm, hoặc cả tỉnh/thành chứa tâm (P1). */
export type ScopeRange = 'near' | 'province';

/** Điều người dùng đã chọn ở thanh khu vực, dùng chung cho cả app. */
export interface ScopeChoice {
  center: ScopeCenter;
  range: ScopeRange;
  /** Lớp lục giác xa nhất đang mở, từ 1; chỉ có nghĩa khi `range` là `near`. */
  layer: number;
}

/** Vị trí của người dùng, theo góc nhìn của khu vực. */
export interface UserPosition {
  /** Chỗ người dùng đứng ở lần lấy vị trí gần nhất; `null` khi chưa lấy được lần nào. */
  origin: LatLng | null;
  /** `true` khi đang chờ thiết bị trả lời. */
  isLocating: boolean;
}

/** Khu vực thật sự đang áp dụng, sau khi ghép lựa chọn với vị trí và dữ liệu tỉnh/thành. */
export type ResolvedScope =
  | { kind: 'locating' }
  | { kind: 'near'; origin: LatLng; layer: number }
  | { kind: 'province'; code: string; name: string; origin: LatLng | null }
  | { kind: 'everywhere'; origin: LatLng | null };

type Locatable = Pick<Place, 'latitude' | 'longitude'>;

export interface ScopeSplit<T> {
  /** Quán thuộc khu vực. */
  inside: T[];
  /** Quán có vị trí nhưng ở ngoài khu vực. */
  outside: T[];
  /** Quán bị ẩn vì chưa có vị trí (chỉ khác rỗng khi đang xem "gần" — P9). */
  withoutLocation: T[];
}

/** Lớp gần nhất có thêm quán, và khoảng cách tới quán gần nhất trong lớp đó. */
export interface NextLayer {
  layer: number;
  nearestMeters: number;
  /** `true` khi trang đang lọc và quán gần nhất này khớp bộ lọc (P27 PLAN-Y8.md). */
  isMatch?: boolean;
}

/** Lựa chọn lúc mở app: gần tôi, 3 km (P2). */
export const DEFAULT_SCOPE_CHOICE: ScopeChoice = {
  center: { kind: 'me' },
  range: 'near',
  layer: FIRST_LAYER,
};

/** Lựa chọn mới khi đổi tâm: về 3 km, riêng tỉnh/thành thì xem cả tỉnh/thành (P6, P8). */
export function chooseCenter(center: ScopeCenter): ScopeChoice {
  return { center, range: center.kind === 'province' ? 'province' : 'near', layer: FIRST_LAYER };
}

/** Lựa chọn mới khi đổi độ rộng, giữ tâm; chọn lại "gần" thì về 3 km (P6). */
export function chooseRange(choice: ScopeChoice, range: ScopeRange): ScopeChoice {
  return { center: choice.center, range, layer: FIRST_LAYER };
}

/**
 * Lựa chọn khi nhóm thay đổi (P26, P27 PLAN-Y4.md): quanh điểm giữa, 3 km. Không còn ai, hoặc chỉ còn
 * mình tôi, thì về "gần tôi" vì không còn gì để tìm ở giữa.
 */
export function chooseGroup(people: readonly GroupPerson[]): ScopeChoice {
  return people.every((person) => person.isMe)
    ? DEFAULT_SCOPE_CHOICE
    : chooseCenter({ kind: 'group', people });
}

/**
 * Lựa chọn khi bấm thẻ "Gần tôi": đang xem gần tôi thì giữ số km đang mở, không thì về 3 km (P20). Đang
 * có nhóm thì giữ nhóm (P28 PLAN-Y4.md).
 */
export function chooseNearMe(choice: ScopeChoice): ScopeChoice {
  if (choice.center.kind !== 'me' && choice.center.kind !== 'group') {
    return DEFAULT_SCOPE_CHOICE;
  }
  return choice.range === 'near' ? choice : chooseRange(choice, 'near');
}

/** Toạ độ để đo khoảng cách và dựng lục giác, hoặc `null` khi chưa biết. */
function centerPoint(
  center: Exclude<ScopeCenter, { kind: 'province' }>,
  position: UserPosition,
): LatLng | null {
  switch (center.kind) {
    case 'me':
      return position.origin;
    case 'spot':
      return { latitude: center.latitude, longitude: center.longitude };
    case 'group':
      return averagePoint(center.people);
  }
}

/** Toạ độ của một quán, hoặc `null` khi quán chưa có vị trí. */
export function locationOf(place: Locatable): LatLng | null {
  return place.latitude === null || place.longitude === null
    ? null
    : { latitude: place.latitude, longitude: place.longitude };
}

/** Tâm khu vực chỉ đổi khi chưa có tâm hoặc đã đi xa hơn 200 m (P15). */
export function shouldMoveOrigin(previous: LatLng | null, next: LatLng): boolean {
  return previous === null || haversineMeters(previous, next) > MIN_ORIGIN_MOVE_METERS;
}

/**
 * Khu vực thật sự áp dụng (P1, P7, P8, P12, P14). Không có vị trí thì là cả nước; đang chờ vị trí
 * đầu tiên hoặc chờ dữ liệu tỉnh/thành thì là `locating`. Đang lấy lại mà đã có vị trí cũ thì dùng
 * vị trí cũ.
 *
 * @param provinces - `null` khi dữ liệu tỉnh/thành chưa tải xong, mảng rỗng khi tải lỗi.
 */
export function resolveScope(
  choice: ScopeChoice,
  position: UserPosition,
  provinces: readonly Province[] | null,
): ResolvedScope {
  const { center } = choice;
  if (center.kind === 'province') {
    return provinces === null
      ? { kind: 'locating' }
      : { kind: 'province', code: center.code, name: center.name, origin: null };
  }

  const origin = centerPoint(center, position);
  if (origin === null) {
    return position.isLocating ? { kind: 'locating' } : { kind: 'everywhere', origin: null };
  }

  if (choice.range === 'near') {
    return { kind: 'near', origin, layer: choice.layer };
  }
  if (provinces === null) {
    return { kind: 'locating' };
  }
  const province = findProvince(provinces, origin);
  return province
    ? { kind: 'province', code: province.code, name: province.name, origin }
    : { kind: 'everywhere', origin };
}

/**
 * Khu vực nên hiện tiếp khi khu vực chung vừa đổi (P42 PLAN-Y2.md): đang hiện quán cả nước mà app tìm
 * lại vị trí thì giữ nguyên, để thứ đang xem không bị thay bằng vòng xoay rồi dựng lại từ đầu.
 *
 * @param shown - Khu vực đang hiện.
 * @param next - Khu vực chung hiện tại.
 */
export function holdScope(shown: ResolvedScope, next: ResolvedScope): ResolvedScope {
  return next.kind === 'locating' && shown.kind === 'everywhere' ? shown : next;
}

/** Tâm để tính khoảng cách của khu vực, hoặc `null` khi khu vực không có tâm. */
export function scopeOrigin(scope: ResolvedScope): LatLng | null {
  return scope.kind === 'locating' ? null : scope.origin;
}

/**
 * Chia quán theo khu vực (P7–P9). Xem "gần" thì quán chưa có vị trí bị ẩn; xem cả tỉnh/thành hoặc
 * cả nước thì quán đó vẫn hiện, vì không biết nó ở đâu để loại ra. Đang chờ vị trí thì cả ba rỗng.
 */
export function splitByScope<T extends Locatable>(
  places: readonly T[],
  scope: ResolvedScope,
  provinces: readonly Province[] | null,
): ScopeSplit<T> {
  const split: ScopeSplit<T> = { inside: [], outside: [], withoutLocation: [] };
  if (scope.kind === 'locating') {
    return split;
  }
  for (const place of places) {
    const location = locationOf(place);
    if (scope.kind === 'everywhere') {
      split.inside.push(place);
    } else if (location === null) {
      (scope.kind === 'near' ? split.withoutLocation : split.inside).push(place);
    } else if (scope.kind === 'near') {
      const isNear = hexLayerOf(scope.origin, location) <= scope.layer;
      (isNear ? split.inside : split.outside).push(place);
    } else {
      const isSameProvince = findProvince(provinces ?? [], location)?.code === scope.code;
      (isSameProvince ? split.inside : split.outside).push(place);
    }
  }
  return split;
}

/**
 * Lớp gần nhất có thêm quán (P5).
 *
 * @param outside - Các quán có vị trí nằm ngoài khu vực đang xem.
 * @returns `null` khi không còn quán nào ở ngoài.
 */
export function findNextLayer(outside: readonly Locatable[], origin: LatLng): NextLayer | null {
  let next: NextLayer | null = null;
  for (const place of outside) {
    const location = locationOf(place);
    if (location === null) {
      continue;
    }
    const layer = hexLayerOf(origin, location);
    const meters = haversineMeters(origin, location);
    if (
      next === null ||
      layer < next.layer ||
      (layer === next.layer && meters < next.nearestMeters)
    ) {
      next = { layer, nearestMeters: meters };
    }
  }
  return next;
}

/** Tên gọi của một nhóm (P26, P27 PLAN-Y4.md), ví dụ "Giữa 3 người", "Gần Người 1". */
export function groupLabel(people: readonly GroupPerson[]): string {
  return people.length === 1 ? 'Gần Người 1' : `Giữa ${people.length} người`;
}

/** Tên của tâm trong câu "… · 3 km". */
function nearLabel(center: ScopeCenter): string {
  switch (center.kind) {
    case 'spot':
      return `Gần ${center.label}`;
    case 'group':
      return groupLabel(center.people);
    case 'me':
    case 'province':
      return 'Gần tôi';
  }
}

/**
 * Chữ trên thanh khu vực (P3), ví dụ "Gần tôi · 3 km", "Cả Nghệ An", "Cả nước". Có nhóm thì luôn kèm tên
 * nhóm, ví dụ "Giữa 3 người · cả Nghệ An" (P26 PLAN-Y4.md).
 */
export function scopeLabel({ center }: ScopeChoice, scope: ResolvedScope): string {
  const group = center.kind === 'group' ? groupLabel(center.people) : null;
  switch (scope.kind) {
    case 'locating':
      return 'Đang tìm vị trí…';
    case 'near':
      return `${nearLabel(center)} · ${hexLayerReachKm(scope.layer).toLocaleString('vi-VN')} km`;
    case 'province':
      return group === null ? `Cả ${scope.name}` : `${group} · cả ${scope.name}`;
    case 'everywhere':
      return group === null ? 'Cả nước' : `${group} · cả nước`;
  }
}

/** Tiêu đề khi khu vực không có quán nào (P19). */
export function emptyScopeTitle(scope: ResolvedScope): string {
  switch (scope.kind) {
    case 'near':
      return 'Chưa có quán nào quanh đây';
    case 'province':
      return `Chưa có quán nào ở ${scope.name}`;
    case 'locating':
    case 'everywhere':
      return 'Chưa có quán nào';
  }
}

/** Khoá đổi khi và chỉ khi tập quán của khu vực có thể đổi, để trang vuốt biết lúc phải xáo lại. */
export function scopeKey(scope: ResolvedScope): string {
  switch (scope.kind) {
    case 'near':
      return `near:${scope.origin.latitude},${scope.origin.longitude}:${scope.layer}`;
    case 'province':
      return `province:${scope.code}`;
    case 'locating':
    case 'everywhere':
      return scope.kind;
  }
}
