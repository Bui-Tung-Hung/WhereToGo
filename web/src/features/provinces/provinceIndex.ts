import type { LatLng } from '../../shared/geo/distance';
import { distanceToRingsMeters, isInsideRings, type Ring } from '../../shared/geo/polygon';

/** Khung bao quanh ranh giới của một tỉnh, để loại nhanh trước khi xét từng cạnh. */
interface BoundingBox {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** Một trong 63 tỉnh/thành trước ngày 01/07/2025. */
export interface Province {
  /** Mã tỉnh của Tổng cục Thống kê (ví dụ `"79"`). */
  code: string;
  name: string;
  rings: readonly Ring[];
  box: BoundingBox;
}

/** Một phần tử của `provinces.generated.json` (do `scripts/build-provinces.mjs` tạo). */
type RawProvince = Pick<Province, 'code' | 'name' | 'rings'>;

/** Điểm ngoài mọi tỉnh (ngoài biển, khe hở do rút gọn) được tính vào tỉnh gần nhất trong tầm này. */
const MAX_SNAP_METERS = 30_000;

/** Năm thành phố trực thuộc trung ương trước 01/07/2025, theo thứ tự đứng đầu danh sách chọn. */
const CENTRAL_CITY_CODES = ['01', '79', '48', '31', '92'];

function boundingBoxOf(rings: readonly Ring[]): BoundingBox {
  const box: BoundingBox = { west: Infinity, south: Infinity, east: -Infinity, north: -Infinity };
  for (const ring of rings) {
    for (const [longitude, latitude] of ring) {
      box.west = Math.min(box.west, longitude);
      box.east = Math.max(box.east, longitude);
      box.south = Math.min(box.south, latitude);
      box.north = Math.max(box.north, latitude);
    }
  }
  return box;
}

function isInsideBox({ latitude, longitude }: LatLng, box: BoundingBox): boolean {
  return (
    longitude >= box.west && longitude <= box.east && latitude >= box.south && latitude <= box.north
  );
}

/** Đọc nội dung `provinces.generated.json` và tính sẵn khung bao của từng tỉnh. */
export function parseProvinces(raw: string): Province[] {
  return (JSON.parse(raw) as RawProvince[]).map((province) => ({
    ...province,
    box: boundingBoxOf(province.rings),
  }));
}

/**
 * Tỉnh/thành chứa `point`; không nằm trong tỉnh nào thì lấy tỉnh gần nhất trong 30 km (P10
 * PLAN-Y2.md).
 *
 * @returns `null` khi điểm ở xa mọi tỉnh (ví dụ ở nước ngoài).
 */
export function findProvince(provinces: readonly Province[], point: LatLng): Province | null {
  const containing = provinces.find(
    (province) => isInsideBox(point, province.box) && isInsideRings(point, province.rings),
  );
  if (containing) {
    return containing;
  }
  let nearest: Province | null = null;
  let nearestMeters = MAX_SNAP_METERS;
  for (const province of provinces) {
    const meters = distanceToRingsMeters(point, province.rings);
    if (meters <= nearestMeters) {
      nearest = province;
      nearestMeters = meters;
    }
  }
  return nearest;
}

/** Tỉnh/thành cho danh sách chọn (P27): 5 thành phố trung ương trước, còn lại theo bảng chữ cái. */
export function sortProvincesForPicker(provinces: readonly Province[]): Province[] {
  const rankOf = ({ code }: Province): number => {
    const index = CENTRAL_CITY_CODES.indexOf(code);
    return index === -1 ? CENTRAL_CITY_CODES.length : index;
  };
  return [...provinces].sort((a, b) => rankOf(a) - rankOf(b) || a.name.localeCompare(b.name, 'vi'));
}
