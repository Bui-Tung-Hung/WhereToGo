import { haversineMeters } from '../../shared/geo/distance';
import { normalizeVi } from '../../shared/text/viNormalize';
import { placeRefFromLink } from '../maps-link/parseGoogleMapsUrl';
import { isSameGooglePlace } from '../maps-link/placeRef';
import { locationOf } from '../place-scope/placeScope';
import type { Place, PlaceWithRelations } from '../places/types';

/** Hai quán tên gần giống nhau phải cách nhau không quá mức này (P21 PLAN-Y11.md). */
const NEARBY_METERS = 200;
/** Số quán nhiều nhất trong một lời nhắc (P24). */
const MAX_SIMILAR_PLACES = 3;
/** Tên giống hệt mà thiếu vị trí thì phải có từ 2 từ trở lên mới tính (P21). */
const MIN_WORDS_WITHOUT_LOCATION = 2;

/** Cách viết khác của "cà phê" (P22), so sau khi đã bỏ dấu. */
const COFFEE_PATTERN = /\b(?:cafe|coffee)\b/g;
/** Mọi ký tự không phải chữ hay số, tức dấu câu và khoảng trắng. */
const SEPARATOR_PATTERN = /[^\p{L}\p{N}]+/u;

/** Phần của một quán cần để tìm quán giống nó. */
export type PlaceCandidate = Pick<
  Place,
  'id' | 'name' | 'googleMapsUrl' | 'latitude' | 'longitude'
>;

/** Một quán giống, kèm hai thứ dùng để xếp thứ tự. */
interface SimilarPlace {
  place: PlaceWithRelations;
  hasSameRef: boolean;
  /** `Infinity` khi một trong hai bên chưa có vị trí. */
  meters: number;
}

/** Các từ của một tên quán, đã bỏ dấu, hoa thường và dấu câu (P22). */
function nameWords(name: string): string[] {
  return normalizeVi(name)
    .replace(COFFEE_PATTERN, 'ca phe')
    .split(SEPARATOR_PATTERN)
    .filter((word) => word !== '');
}

/** Mọi từ của tên ngắn hơn đều có trong tên kia (P22). */
function areNamesClose(first: readonly string[], second: readonly string[]): boolean {
  const [shorter, longer] = first.length <= second.length ? [first, second] : [second, first];
  return shorter.length > 0 && shorter.every((word) => longer.includes(word));
}

/** Hai tên giống có đủ để coi là cùng một quán không, xét theo khoảng cách (P21, ý b và c). */
function isSameByName(
  first: readonly string[],
  second: readonly string[],
  meters: number | null,
): boolean {
  if (meters !== null) {
    return meters <= NEARBY_METERS && areNamesClose(first, second);
  }
  return first.length >= MIN_WORDS_WITHOUT_LOCATION && first.join(' ') === second.join(' ');
}

/** Cùng mã Google đứng trước, rồi tới gần nhất (P24). */
function compareSimilar(first: SimilarPlace, second: SimilarPlace): number {
  if (first.hasSameRef !== second.hasSameRef) {
    return first.hasSameRef ? -1 : 1;
  }
  // Không trừ trực tiếp vì `Infinity − Infinity` là `NaN`.
  return first.meters === second.meters ? 0 : first.meters < second.meters ? -1 : 1;
}

/**
 * Các quán có vẻ là cùng một quán với `candidate` (P21–P24 PLAN-Y11.md): cùng mã Google, hoặc tên gần
 * giống và ở gần nhau, hoặc tên giống hệt mà một bên chưa có vị trí. Không tính chính `candidate` và quán
 * bị từ chối.
 *
 * @param places - Các quán người dùng đang thấy được.
 * @returns Nhiều nhất 3 quán: cùng mã Google đứng trước, rồi tới gần nhất.
 */
export function findSimilarPlaces(
  candidate: PlaceCandidate,
  places: readonly PlaceWithRelations[],
): PlaceWithRelations[] {
  const candidateRef = placeRefFromLink(candidate.googleMapsUrl);
  const candidateWords = nameWords(candidate.name);
  const candidateLocation = locationOf(candidate);

  const similar: SimilarPlace[] = [];
  for (const place of places) {
    if (place.id === candidate.id || place.reviewStatus === 'rejected') {
      continue;
    }
    const location = locationOf(place);
    const meters =
      candidateLocation && location ? haversineMeters(candidateLocation, location) : null;
    const hasSameRef = isSameGooglePlace(candidateRef, placeRefFromLink(place.googleMapsUrl));
    if (hasSameRef || isSameByName(candidateWords, nameWords(place.name), meters)) {
      similar.push({ place, hasSameRef, meters: meters ?? Infinity });
    }
  }

  return similar
    .sort(compareSimilar)
    .slice(0, MAX_SIMILAR_PLACES)
    .map(({ place }) => place);
}
