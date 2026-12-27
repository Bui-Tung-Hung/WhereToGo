import { haversineMeters, type LatLng } from '../../shared/geo/distance';
import { normalizeVi } from '../../shared/text/viNormalize';
import { locationOf } from '../place-scope/placeScope';
import { buildSearchableText, tokenizeQuery } from './placeFilters';
import type { PlaceWithRelations } from './types';

/** Số quán gợi ý tối đa (P37 PLAN-Y2.md). */
const MAX_SUGGESTIONS = 6;

const NO_IDS: ReadonlySet<string> = new Set();

export interface PlaceSuggestions {
  /** Các quán khớp nhất, tối đa {@link MAX_SUGGESTIONS}. */
  suggestions: PlaceWithRelations[];
  /** Tổng số quán khớp, kể cả các quán không nằm trong `suggestions`. */
  total: number;
}

/**
 * Hạng khớp, nhỏ là đứng trước (P38): 0 tên bắt đầu bằng cả cụm đã gõ; 1 mỗi từ đã gõ đều mở đầu
 * một từ trong tên; 2 tên có chứa đủ các từ; 3 phải nhờ tới địa chỉ, ghi chú, câu chuyện, nhãn.
 */
function matchRank(placeName: string, tokens: readonly string[]): number {
  const name = normalizeVi(placeName);
  if (name.startsWith(tokens.join(' '))) {
    return 0;
  }
  if (tokens.every((token) => ` ${name}`.includes(` ${token}`))) {
    return 1;
  }
  return tokens.every((token) => name.includes(token)) ? 2 : 3;
}

/**
 * Gợi ý quán trong app khi đang gõ (P37, P38 PLAN-Y2.md; P26 PLAN-Y8.md).
 *
 * @param places - Các quán được phép gợi ý (đã qua bộ lọc của trang).
 * @param query - Chữ đang gõ; gõ nhiều từ thì quán phải khớp mọi từ, không phân biệt dấu.
 * @param origin - Tâm khu vực, để quán cùng hạng thì gần đứng trước và quán chưa có vị trí đứng sau
 *   cùng. `null` thì cùng hạng xếp mới cập nhật trước.
 * @param unclearIds - Các quán chưa rõ có khớp bộ lọc không: cùng hạng thì đứng sau quán khớp.
 */
export function suggestPlaces(
  places: readonly PlaceWithRelations[],
  query: string,
  tagNameById: ReadonlyMap<string, string>,
  origin: LatLng | null,
  unclearIds: ReadonlySet<string> = NO_IDS,
): PlaceSuggestions {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) {
    return { suggestions: [], total: 0 };
  }

  const matches = places
    .filter((place) => {
      const searchableText = buildSearchableText(place, tagNameById);
      return tokens.every((token) => searchableText.includes(token));
    })
    .map((place) => {
      const location = locationOf(place);
      return {
        place,
        rank: matchRank(place.name, tokens),
        meters: origin && location ? haversineMeters(origin, location) : Number.MAX_VALUE,
      };
    })
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        Number(unclearIds.has(a.place.id)) - Number(unclearIds.has(b.place.id)) ||
        a.meters - b.meters ||
        b.place.updatedAt.localeCompare(a.place.updatedAt),
    );
  return {
    suggestions: matches.slice(0, MAX_SUGGESTIONS).map((match) => match.place),
    total: matches.length,
  };
}
