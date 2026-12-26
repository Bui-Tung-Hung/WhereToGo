import {
  formatRanges,
  WEEKDAY_LABELS,
  WEEKDAYS,
  type OpeningHours,
} from '../opening-hours/openingHours';
import type { PlacePayload, PlacePayloadPhoto } from '../places/placePayload';
import { FACETS, namesByFacet, type FacetId } from '../tags/facets';
import type { Tag } from '../tags/tagRepository';
import { formatVndRange } from '../../shared/money/vnd';

/** Chữ hiện cho giá trị trống (P5 PLAN-SELFHOST-2C.md). */
export const EMPTY_VALUE = '(trống)';
const NO_OPENING_HOURS = '(chưa có)';
const DELETED_CATEGORY = '(nhóm đã xoá)';
const COORDINATE_DIGITS = 6;

/** Tên nhóm theo id và mọi lựa chọn của bộ lọc, để hiện tên thay vì id. */
export interface PlaceDiffNames {
  categories: Readonly<Record<string, string>>;
  tags: readonly Tag[];
}

/** Các mục được so, theo thứ tự hiện; mỗi tầng của bộ lọc là một mục (P17 PLAN-Y8.md). */
export type PlaceDiffKey =
  | 'name'
  | 'address'
  | 'location'
  | 'googleMapsUrl'
  | 'googlePlaceRef'
  | 'price'
  | 'openingHours'
  | 'story'
  | 'categories'
  | FacetId;

/** Một mục khác nhau, cả hai bên đã đổi sang chuỗi hiển thị. */
export interface PlaceFieldChange {
  key: PlaceDiffKey;
  label: string;
  before: string;
  after: string;
}

/** Thay đổi về ảnh. */
export interface PlacePhotoChanges {
  /** Có ở sau, không có ở trước. */
  added: PlacePayloadPhoto[];
  /** Có ở trước, không có ở sau. */
  removed: PlacePayloadPhoto[];
  /** Các ảnh có ở cả hai bên đứng khác thứ tự. */
  reordered: boolean;
}

/** Kết quả so sánh hai dữ liệu quán. */
export interface PlaceDiff {
  fields: PlaceFieldChange[];
  photos: PlacePhotoChanges;
  hasChanges: boolean;
}

/** Một mục so: tên mục và cách đổi dữ liệu quán sang chuỗi hiển thị. */
interface DiffField {
  key: PlaceDiffKey;
  label: string;
  format: (payload: PlacePayload, names: PlaceDiffNames) => string;
}

function formatText(value: string | null): string {
  return value === null || value.trim() === '' ? EMPTY_VALUE : value;
}

function formatLocation(payload: PlacePayload): string {
  if (payload.latitude === null || payload.longitude === null) {
    return EMPTY_VALUE;
  }
  return `${payload.latitude.toFixed(COORDINATE_DIGITS)}, ${payload.longitude.toFixed(COORDINATE_DIGITS)}`;
}

function formatOpeningHours(hours: OpeningHours | null): string {
  if (hours === null) {
    return NO_OPENING_HOURS;
  }
  return WEEKDAYS.map((day) => `${WEEKDAY_LABELS[day]}: ${formatRanges(hours[day] ?? [])}`).join(
    '; ',
  );
}

function formatCategories(ids: readonly string[], names: Readonly<Record<string, string>>): string {
  if (ids.length === 0) {
    return EMPTY_VALUE;
  }
  return ids
    .map((id) => names[id] ?? DELETED_CATEGORY)
    .sort((a, b) => a.localeCompare(b, 'vi'))
    .join(', ');
}

/**
 * Các lựa chọn thuộc một tầng. Lựa chọn đã bị xoá thì bỏ qua, vì duyệt hay khôi phục đều bỏ qua nó
 * (P17 PLAN-Y8.md).
 */
function formatFacet(tagIds: readonly string[], tags: readonly Tag[], facetId: FacetId): string {
  const line = namesByFacet(tagIds, tags).find(({ facet }) => facet.id === facetId);
  return line ? line.names.join(', ') : EMPTY_VALUE;
}

/** Thứ tự và cách hiện các mục (P5 PLAN-SELFHOST-2C.md). */
const DIFF_FIELDS: readonly DiffField[] = [
  { key: 'name', label: 'Tên', format: (p) => formatText(p.name) },
  { key: 'address', label: 'Địa chỉ', format: (p) => formatText(p.address) },
  { key: 'location', label: 'Vị trí', format: (p) => formatLocation(p) },
  { key: 'googleMapsUrl', label: 'Link Google Maps', format: (p) => formatText(p.google_maps_url) },
  {
    key: 'googlePlaceRef',
    label: 'Mã quán trên Google',
    format: (p) => formatText(p.google_place_ref),
  },
  {
    key: 'price',
    label: 'Khoảng giá',
    format: (p) => formatVndRange(p.price_min_vnd, p.price_max_vnd) ?? EMPTY_VALUE,
  },
  { key: 'openingHours', label: 'Giờ mở cửa', format: (p) => formatOpeningHours(p.opening_hours) },
  { key: 'story', label: 'Câu chuyện', format: (p) => formatText(p.story) },
  {
    key: 'categories',
    label: 'Nhóm',
    format: (p, names) => formatCategories(p.category_ids, names.categories),
  },
  ...FACETS.map((facet): DiffField => ({
    key: facet.id,
    label: facet.label,
    format: (p, names) => formatFacet(p.tag_ids, names.tags, facet.id),
  })),
];

function diffPhotos(
  before: readonly PlacePayloadPhoto[],
  after: readonly PlacePayloadPhoto[],
): PlacePhotoChanges {
  const beforeIds = new Set(before.map((photo) => photo.id));
  const afterIds = new Set(after.map((photo) => photo.id));
  const commonBefore = before.filter((photo) => afterIds.has(photo.id)).map((photo) => photo.id);
  const commonAfter = after.filter((photo) => beforeIds.has(photo.id)).map((photo) => photo.id);
  return {
    added: after.filter((photo) => !beforeIds.has(photo.id)),
    removed: before.filter((photo) => !afterIds.has(photo.id)),
    reordered: commonBefore.some((id, index) => id !== commonAfter[index]),
  };
}

/** Gom danh sách nhóm và lựa chọn của bộ lọc thành dữ liệu tra tên cho `diffPlacePayloads`. */
export function buildDiffNames(
  categories: readonly { id: string; name: string }[],
  tags: readonly Tag[],
): PlaceDiffNames {
  return {
    categories: Object.fromEntries(categories.map((item) => [item.id, item.name])),
    tags,
  };
}

/**
 * So hai dữ liệu quán (P5 PLAN-SELFHOST-2C.md) theo chuỗi hiển thị: hai bên hiện giống nhau thì
 * coi là không đổi. Dùng cho đề xuất (hiện tại → đề xuất) và phiên bản (hiện tại → bản cũ).
 *
 * @param before Dữ liệu bên trước (thường là nội dung hiện tại của quán).
 * @param after Dữ liệu bên sau (đề xuất, hoặc ảnh chụp của một phiên bản).
 * @param names Kết quả `buildDiffNames`; danh sách lựa chọn phải tải xong, nếu không các tầng sẽ
 *   bị coi là trống.
 */
export function diffPlacePayloads(
  before: PlacePayload,
  after: PlacePayload,
  names: PlaceDiffNames,
): PlaceDiff {
  const fields: PlaceFieldChange[] = [];
  for (const field of DIFF_FIELDS) {
    const beforeText = field.format(before, names);
    const afterText = field.format(after, names);
    if (beforeText !== afterText) {
      fields.push({ key: field.key, label: field.label, before: beforeText, after: afterText });
    }
  }
  const photos = diffPhotos(before.photos, after.photos);
  const hasChanges =
    fields.length > 0 || photos.added.length > 0 || photos.removed.length > 0 || photos.reordered;
  return { fields, photos, hasChanges };
}
