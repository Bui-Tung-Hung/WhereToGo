import type { Place } from '../places/types';

/** Vì sao một quán nằm trong "Cá nhân": mình đăng, có ngôi sao, hoặc đã từng thả tim. */
export type PersonalMark = 'own' | 'starred' | 'liked';

/** Các trường quyết định một quán có nằm trong "Cá nhân" không. */
type MarkedPlace = Pick<Place, 'userId' | 'favoritedAt' | 'likeCount'>;

/**
 * Các nhãn của quán với người đang xem (P13 PLAN-Y7.md). Quán vừa có sao vừa đã thả tim thì chỉ ghi sao.
 *
 * @param userId - Người đang đăng nhập; `null` thì không quán nào là quán mình đăng.
 * @returns Mảng rỗng khi quán không thuộc "Cá nhân".
 */
export function personalMarks(place: MarkedPlace, userId: string | null): PersonalMark[] {
  const marks: PersonalMark[] = [];
  if (userId !== null && place.userId === userId) {
    marks.push('own');
  }
  if (place.favoritedAt !== null) {
    marks.push('starred');
  } else if (place.likeCount > 0) {
    marks.push('liked');
  }
  return marks;
}

/** Quán có nằm trong "Cá nhân" của người đang xem không. */
export function isPersonal(place: MarkedPlace, userId: string | null): boolean {
  return personalMarks(place, userId).length > 0;
}

/** Gỡ được khỏi "Cá nhân" không: quán mình đăng thì luôn ở đó. */
export function canRemove(place: MarkedPlace, userId: string | null): boolean {
  const marks = personalMarks(place, userId);
  return marks.length > 0 && !marks.includes('own');
}
