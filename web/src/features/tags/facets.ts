import type { PlaceWithRelations } from '../places/types';
import type { Tag } from './tagRepository';

/** Id các tầng của bộ lọc, theo thứ tự hiện trong app (khớp `check` của cột `tags.facet`). */
export const FACET_IDS = ['purpose', 'people', 'vibe', 'seating', 'amenity', 'dish'] as const;

export type FacetId = (typeof FACET_IDS)[number];

/** Một tầng của bộ lọc (P3 PLAN-Y8.md); tên cố định trong app. */
export interface Facet {
  id: FacetId;
  label: string;
  /** Lọc nhiều lựa chọn trong tầng: quán có một cái là khớp (`any`), hay phải có đủ (`all`). */
  match: 'any' | 'all';
  /** Câu giải thích hiện dưới các lựa chọn, ở cả form và bộ lọc. */
  hint: string | null;
  /** Câu giải thích chỉ có nghĩa khi lọc. */
  filterHint: string | null;
}

export const FACETS: readonly Facet[] = [
  { id: 'purpose', label: 'Mục đích', match: 'any', hint: null, filterHint: null },
  {
    id: 'people',
    label: 'Số người',
    match: 'any',
    hint: 'Đông đúc: nhóm từ 7 người.',
    filterHint: null,
  },
  { id: 'vibe', label: 'Không khí', match: 'any', hint: null, filterHint: null },
  { id: 'seating', label: 'Chỗ ngồi', match: 'any', hint: null, filterHint: null },
  {
    id: 'amenity',
    label: 'Tiện ích',
    match: 'all',
    hint: null,
    filterHint: 'Quán phải có đủ các tiện ích đã chọn.',
  },
  { id: 'dish', label: 'Món chính', match: 'any', hint: null, filterHint: null },
];

/** Một tầng và các lựa chọn của nó. */
export interface FacetGroup {
  facet: Facet;
  tags: Tag[];
}

/** Nhóm và lựa chọn của quán lúc mở form. */
export type PlaceFacets = Pick<PlaceWithRelations, 'categoryIds' | 'tagIds'>;

function isPurpose(tag: Tag): boolean {
  return tag.facet === 'purpose';
}

/** Xếp lựa chọn theo tầng, giữ thứ tự trong tầng; tầng không có lựa chọn nào thì bỏ. */
export function groupByFacet(tags: readonly Tag[]): FacetGroup[] {
  return FACETS.map((facet) => ({
    facet,
    tags: tags.filter((tag) => tag.facet === facet.id),
  })).filter((group) => group.tags.length > 0);
}

/** Các lựa chọn hiện ở ít nhất một nhóm trong `categoryIds` (P10); không có nhóm nào thì rỗng. */
export function offeredTags(tags: readonly Tag[], categoryIds: readonly string[]): Tag[] {
  return tags.filter((tag) => tag.categoryIds.some((id) => categoryIds.includes(id)));
}

/**
 * Các lựa chọn hiện trong form quán (P11): cái hợp với nhóm đang chọn, cộng cái quán đã có sẵn mà
 * nhóm của quán lúc mở form không cho hiện (admin vừa bỏ nhóm đó, hoặc tạo từ bản web cũ). Nhờ vậy
 * người sửa thấy và giữ được chúng, thay vì mất lúc lưu mà không biết.
 *
 * @param initial - Nhóm và lựa chọn của quán lúc mở form.
 */
export function formTags(
  tags: readonly Tag[],
  categoryIds: readonly string[],
  initial: PlaceFacets,
): Tag[] {
  const offered = new Set(offeredTags(tags, categoryIds));
  const offeredAtOpen = new Set(offeredTags(tags, initial.categoryIds));
  return tags.filter(
    (tag) => offered.has(tag) || (initial.tagIds.includes(tag.id) && !offeredAtOpen.has(tag)),
  );
}

/**
 * Còn thiếu Mục đích hay không (P8). Nhóm không có Mục đích nào để chọn thì không tính là thiếu.
 *
 * @param shownTags - Kết quả của {@link formTags}; `undefined` khi chưa tải được danh sách, lúc đó
 *   tính là thiếu.
 */
export function isMissingPurpose(
  tagIds: readonly string[],
  shownTags: readonly Tag[] | undefined,
): boolean {
  if (shownTags === undefined) {
    return true;
  }
  const purposes = shownTags.filter(isPurpose);
  return purposes.length > 0 && !purposes.some((tag) => tagIds.includes(tag.id));
}

/** Trong `tagIds` có Mục đích nào không. */
export function hasPurpose(tagIds: readonly string[], tags: readonly Tag[]): boolean {
  return tags.some((tag) => isPurpose(tag) && tagIds.includes(tag.id));
}

/**
 * Bỏ các lựa chọn đang ẩn trong form (P11). Id không có trong `allTags` thì giữ, để danh sách chưa
 * tải xong không làm mất dữ liệu; database tự bỏ qua id đã bị xoá.
 *
 * @param shownTags - Kết quả của {@link formTags}.
 */
export function dropHiddenTagIds(
  tagIds: readonly string[],
  shownTags: readonly Tag[],
  allTags: readonly Tag[],
): string[] {
  const shownIds = new Set(shownTags.map((tag) => tag.id));
  const knownIds = new Set(allTags.map((tag) => tag.id));
  return tagIds.filter((id) => shownIds.has(id) || !knownIds.has(id));
}

/** Tên các lựa chọn trong `tagIds`, chia theo tầng; tầng trống và id không còn thì bỏ. */
export function namesByFacet(
  tagIds: readonly string[],
  tags: readonly Tag[],
): { facet: Facet; names: string[] }[] {
  return groupByFacet(tags.filter((tag) => tagIds.includes(tag.id))).map((group) => ({
    facet: group.facet,
    names: group.tags.map((tag) => tag.name),
  }));
}

/** Tên theo id, chỉ gồm Mục đích — cho thẻ quán và bảng thông tin nhanh (P15). */
export function purposeNames(tags: readonly Tag[]): Map<string, string> {
  return new Map(tags.filter(isPurpose).map((tag) => [tag.id, tag.name]));
}

/**
 * Các quán chỉ có đúng một Mục đích là `tag` — xoá nó, hoặc chuyển nó sang tầng khác, thì các quán
 * này mất Mục đích cuối cùng (P6). `tag` không phải Mục đích thì luôn rỗng.
 */
export function findPlacesOnlyWithPurpose(
  places: readonly PlaceWithRelations[],
  tag: Tag,
  tags: readonly Tag[],
): PlaceWithRelations[] {
  if (!isPurpose(tag)) {
    return [];
  }
  const purposeIds = new Set(tags.filter(isPurpose).map(({ id }) => id));
  return places.filter((place) => {
    const placePurposes = place.tagIds.filter((id) => purposeIds.has(id));
    return placePurposes.length === 1 && placePurposes[0] === tag.id;
  });
}

/** Câu báo khi còn `count` quán chỉ có đúng Mục đích sắp xoá hoặc sắp chuyển tầng (P6). */
export function lastPurposeMessage(count: number): string {
  return `${count} địa điểm chỉ có mục đích này. Hãy chọn mục đích khác cho chúng trước.`;
}
