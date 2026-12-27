import { useMemo, useState } from 'react';
import type { PlaceWithRelations } from '../places/types';
import type { DeckEntry } from './swipeDeck';
import { addEntry, likedPlaceIds, removeEntry } from './swipeLog';

export interface LikedPlaces {
  /** Các quán vừa thích, thích trước đứng trước; quán đã bị xoá thì không có. */
  likedPlaces: PlaceWithRelations[];
  recordSwipe: (entry: DeckEntry) => void;
  /** Bỏ một lượt đã hoàn tác hoặc không ghi được. */
  revertSwipe: (eventId: string) => void;
  clear: () => void;
}

/**
 * Các quán vừa thích trong lần mở trang Vuốt này (P6, P7 PLAN-Y11.md). Đặt ở trang, không đặt ở bộ thẻ:
 * bộ thẻ dựng lại từ đầu mỗi khi đổi bộ lọc hoặc khu vực.
 *
 * @param placesById - Bản mới nhất của mọi quán.
 */
export function useLikedPlaces(placesById: ReadonlyMap<string, PlaceWithRelations>): LikedPlaces {
  const [log, setLog] = useState<readonly DeckEntry[]>([]);
  const likedPlaces = useMemo(
    () => likedPlaceIds(log).flatMap((id) => placesById.get(id) ?? []),
    [log, placesById],
  );

  return {
    likedPlaces,
    recordSwipe: (entry) => setLog((current) => addEntry(current, entry)),
    revertSwipe: (eventId) => setLog((current) => removeEntry(current, eventId)),
    clear: () => setLog([]),
  };
}
