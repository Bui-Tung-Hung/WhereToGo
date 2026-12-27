import type { DeckEntry } from './swipeDeck';

/**
 * Nhật ký các lượt vuốt của một lần mở trang Vuốt, cũ nhất ở đầu (P6–P8 PLAN-Y11.md): hàm thuần. Khác
 * với lịch sử trong bộ thẻ, nhật ký còn nguyên khi bộ thẻ được dựng lại.
 */

/** Thêm một lượt vào cuối nhật ký; trùng `eventId` thì trả nguyên. */
export function addEntry(log: readonly DeckEntry[], entry: DeckEntry): readonly DeckEntry[] {
  return log.some(({ eventId }) => eventId === entry.eventId) ? log : [...log, entry];
}

/** Bỏ một lượt đã hoàn tác hoặc không ghi được. */
export function removeEntry(log: readonly DeckEntry[], eventId: string): readonly DeckEntry[] {
  return log.filter((entry) => entry.eventId !== eventId);
}

/**
 * Id các quán có lượt gần nhất là thích, thích trước đứng trước. Thích lại một quán đang có thì quán giữ
 * chỗ cũ; bỏ qua thì quán rời danh sách.
 */
export function likedPlaceIds(log: readonly DeckEntry[]): string[] {
  const liked = new Set<string>();
  for (const { placeId, direction } of log) {
    if (direction === 'like') {
      liked.add(placeId);
    } else {
      liked.delete(placeId);
    }
  }
  return [...liked];
}
