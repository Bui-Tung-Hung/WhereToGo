import { formatVndRange } from '../../shared/money/vnd';
import { placeRefFromLink } from '../maps-link/parseGoogleMapsUrl';
import { googleCid } from '../maps-link/placeRef';
import { exactMapsLink } from '../places/buildGoogleMapsLink';
import type { Place } from '../places/types';

/**
 * Nội dung tin nhắn gửi quán cho bạn bè (P14–P18 PLAN-Y11.md): hàm thuần, không phụ thuộc UI.
 */

/** Số quán tối đa trong một tin (P18). */
export const MAX_SHARED_PLACES = 10;

const LIST_INTRO = 'Đi quán nào? Trả lời bằng số nhé.';

/** Chỉ các trường được đưa vào tin, để ghi chú, sao, trạng thái riêng không lọt ra ngoài. */
export type PlaceToShare = Pick<
  Place,
  'name' | 'address' | 'priceMinVnd' | 'priceMaxVnd' | 'googleMapsUrl' | 'latitude' | 'longitude'
>;

/** Chỉ gửi được quán đã duyệt và chưa bị xoá (P17). */
export function canSharePlace(place: Pick<Place, 'reviewStatus' | 'deletedAt'>): boolean {
  return place.reviewStatus === 'approved' && place.deletedAt === null;
}

/** Các quán sẽ có trong tin, đúng thứ tự và số lượng: bỏ quán không gửi được, lấy 10 quán đầu. */
export function sharedPlaces<T extends Pick<Place, 'reviewStatus' | 'deletedAt'>>(
  places: readonly T[],
): T[] {
  return places.filter(canSharePlace).slice(0, MAX_SHARED_PLACES);
}

/** Link ngắn theo mã Google, không có mã thì link trỏ đúng quán, không có nữa thì `null` (P16). */
function shareLink(place: PlaceToShare): string | null {
  const cid = googleCid(placeRefFromLink(place.googleMapsUrl));
  return cid ? `https://maps.google.com/?cid=${cid}` : exactMapsLink(place);
}

/** Đổi xuống dòng thành dấu cách, để mỗi phần của tin nằm trên một dòng. */
function toOneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Tin một quán: tên, địa chỉ, giá, link; thiếu phần nào thì bỏ dòng đó (P14). */
export function placeShareText(place: PlaceToShare): string {
  const price = formatVndRange(place.priceMinVnd, place.priceMaxVnd);
  return [
    toOneLine(place.name),
    place.address ? toOneLine(place.address) : null,
    price ? `Giá: ${price}` : null,
    shareLink(place),
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Tin nhiều quán, có đánh số để người nhận trả lời; chỉ một quán thì như {@link placeShareText} (P15).
 *
 * @param places - Kết quả của {@link sharedPlaces}, không rỗng.
 */
export function placeListShareText(places: readonly PlaceToShare[]): string {
  const [only] = places;
  if (only && places.length === 1) {
    return placeShareText(only);
  }
  const blocks = places.map((place, index) => `${index + 1}. ${placeShareText(place)}`);
  return [LIST_INTRO, ...blocks].join('\n\n');
}
