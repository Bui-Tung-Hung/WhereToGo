import { overlapsSegment, type PriceSegment } from '../../shared/money/priceSegments';
import { isOpenAt } from '../opening-hours/openingHours';
import type { PlaceWithRelations } from '../places/types';
import { groupByFacet, offeredTags, type Facet } from '../tags/facets';
import type { Tag } from '../tags/tagRepository';

/** Điều người dùng đã chọn trong bộ lọc, dùng chung cho cả app (P31 PLAN-Y8.md). */
export interface FilterSelection {
  /** Id các lựa chọn, của mọi tầng và mọi nhóm. */
  tagIds: readonly string[];
  priceSegment: PriceSegment | null;
  isOpenNow: boolean;
}

export const EMPTY_SELECTION: FilterSelection = {
  tagIds: [],
  priceSegment: null,
  isOpenNow: false,
};

/** Một tầng đang lọc. */
interface FacetCriterion {
  match: Facet['match'];
  /** Các lựa chọn đang lọc, có ít nhất một. */
  wanted: readonly Tag[];
  /** Id mọi lựa chọn của tầng, để biết quán đã điền tầng này chưa. */
  facetTagIds: ReadonlySet<string>;
}

/** Phần của {@link FilterSelection} có hiệu lực ở một trang (P22, P23). */
export interface PageFilter {
  facets: readonly FacetCriterion[];
  priceSegment: PriceSegment | null;
  isOpenNow: boolean;
}

/** Quán so với bộ lọc: khớp, chưa ghi đủ thông tin để biết, hoặc không khớp. */
export type Fit = 'match' | 'unclear' | 'no';

type Filterable = Pick<
  PlaceWithRelations,
  'tagIds' | 'categoryIds' | 'priceMinVnd' | 'priceMaxVnd' | 'openingHours'
>;

/** Các lựa chọn hiện ở trang: của nhóm `categoryId`, hoặc của mọi nhóm khi trang không có nhóm. */
export function pageTags(tags: readonly Tag[], categoryId: string | null): readonly Tag[] {
  return categoryId === null ? tags : offeredTags(tags, [categoryId]);
}

/**
 * Phần lựa chọn áp dụng cho một trang (P22, P23): bỏ lựa chọn không hiện ở nhóm của trang và lựa chọn
 * đã bị xoá. Giá và "Đang mở" luôn áp dụng.
 *
 * @param tags - Mọi lựa chọn đang có.
 * @param categoryId - Nhóm của trang; `null` là mọi nhóm.
 */
export function resolvePageFilter(
  selection: FilterSelection,
  tags: readonly Tag[],
  categoryId: string | null,
): PageFilter {
  const wanted = pageTags(tags, categoryId).filter((tag) => selection.tagIds.includes(tag.id));
  return {
    facets: groupByFacet(wanted).map((group) => ({
      match: group.facet.match,
      wanted: group.tags,
      facetTagIds: new Set(tags.filter((tag) => tag.facet === group.facet.id).map((tag) => tag.id)),
    })),
    priceSegment: selection.priceSegment,
    isOpenNow: selection.isOpenNow,
  };
}

/** Trang có đang lọc gì không. */
export function isFilterActive({ facets, priceSegment, isOpenNow }: PageFilter): boolean {
  return facets.length > 0 || priceSegment !== null || isOpenNow;
}

/** Chuỗi đổi khi và chỉ khi phần áp dụng đổi, không phụ thuộc thứ tự bấm. */
export function pageFilterKey({ facets, priceSegment, isOpenNow }: PageFilter): string {
  const tagIds = facets.flatMap((facet) => facet.wanted.map((tag) => tag.id)).sort();
  return [tagIds.join(','), priceSegment?.id ?? '', isOpenNow ? 'open' : ''].join('|');
}

/** Chữ trên nút lọc (P20): "Mục đích", "Ăn no", hoặc "Mục đích · 2". */
export function filterButtonLabel(name: string, selectedNames: readonly string[]): string {
  const [firstName] = selectedNames;
  if (firstName === undefined) {
    return name;
  }
  return selectedNames.length === 1 ? firstName : `${name} · ${selectedNames.length}`;
}

/** Quán so với một tầng đang lọc: bảng ở mục 3.4 PLAN-Y8.md. */
function facetFit(place: Filterable, { match, wanted, facetTagIds }: FacetCriterion): Fit {
  function isSatisfied(test: (tag: Tag) => boolean): boolean {
    return match === 'all' ? wanted.every(test) : wanted.some(test);
  }
  if (isSatisfied((tag) => place.tagIds.includes(tag.id))) {
    return 'match';
  }
  if (place.tagIds.some((tagId) => facetTagIds.has(tagId))) {
    return 'no';
  }
  // Quán chưa điền tầng này: chỉ "chưa rõ" khi quán có thể có lựa chọn đang lọc.
  const canHaveWanted =
    place.categoryIds.length === 0 ||
    isSatisfied((tag) => tag.categoryIds.some((id) => place.categoryIds.includes(id)));
  return canHaveWanted ? 'unclear' : 'no';
}

function priceFit(place: Filterable, segment: PriceSegment): Fit {
  if (place.priceMinVnd === null && place.priceMaxVnd === null) {
    return 'unclear';
  }
  const price = { lower: place.priceMinVnd, upper: place.priceMaxVnd };
  return overlapsSegment(price, segment) ? 'match' : 'no';
}

function openFit(place: Filterable, now: Date): Fit {
  switch (isOpenAt(place.openingHours, now)) {
    case 'open':
      return 'match';
    case 'unknown':
      return 'unclear';
    case 'closed':
      return 'no';
  }
}

/**
 * Quán có khớp bộ lọc của trang không (P24, P25). Một tầng không khớp là không khớp; không thì một
 * tầng chưa rõ là chưa rõ. Không lọc gì thì mọi quán đều khớp.
 */
export function fitOf(place: Filterable, filter: PageFilter, now: Date): Fit {
  const fits = filter.facets.map((facet) => facetFit(place, facet));
  if (filter.priceSegment !== null) {
    fits.push(priceFit(place, filter.priceSegment));
  }
  if (filter.isOpenNow) {
    fits.push(openFit(place, now));
  }
  if (fits.includes('no')) {
    return 'no';
  }
  return fits.includes('unclear') ? 'unclear' : 'match';
}

/** Tách quán khớp và quán chưa rõ, giữ thứ tự; quán không khớp thì bỏ. */
export function splitByFit<T extends Filterable>(
  places: readonly T[],
  filter: PageFilter,
  now: Date,
): { matching: T[]; unclear: T[] } {
  const matching: T[] = [];
  const unclear: T[] = [];
  for (const place of places) {
    const fit = fitOf(place, filter, now);
    if (fit === 'match') {
      matching.push(place);
    } else if (fit === 'unclear') {
      unclear.push(place);
    }
  }
  return { matching, unclear };
}
