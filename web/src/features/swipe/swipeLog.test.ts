import { describe, expect, it } from 'vitest';
import type { DeckEntry, SwipeDirection } from './swipeDeck';
import { addEntry, likedPlaceIds, removeEntry } from './swipeLog';

/** Nhật ký từ các cặp `[quán, hướng]`, mã lượt là `e0`, `e1`… */
function makeLog(...swipes: [string, SwipeDirection][]): readonly DeckEntry[] {
  return swipes.reduce<readonly DeckEntry[]>(
    (log, [placeId, direction], index) =>
      addEntry(log, { placeId, direction, eventId: `e${index}` }),
    [],
  );
}

describe('swipeLog', () => {
  it('V1. thích, bỏ qua, thích: đúng hai quán, đúng thứ tự', () => {
    expect(likedPlaceIds(makeLog(['a', 'like'], ['b', 'skip'], ['c', 'like']))).toEqual(['a', 'c']);
  });

  it('V2. gỡ lượt cuối thì quán rời danh sách', () => {
    const log = makeLog(['a', 'like'], ['b', 'like']);

    expect(likedPlaceIds(removeEntry(log, 'e1'))).toEqual(['a']);
  });

  it('V2. gỡ lượt "bỏ qua" sau một lượt "thích" cùng quán thì quán trở lại', () => {
    const log = makeLog(['a', 'like'], ['a', 'skip']);

    expect(likedPlaceIds(log)).toEqual([]);
    expect(likedPlaceIds(removeEntry(log, 'e1'))).toEqual(['a']);
  });

  it('V3. thích lại một quán đang có thì giữ chỗ cũ, không lặp', () => {
    expect(likedPlaceIds(makeLog(['a', 'like'], ['b', 'like'], ['a', 'like']))).toEqual(['a', 'b']);
  });

  it('V3. thích rồi bỏ qua thì không còn; bỏ qua rồi thích lại thì đứng cuối', () => {
    expect(
      likedPlaceIds(makeLog(['a', 'like'], ['b', 'like'], ['a', 'skip'], ['a', 'like'])),
    ).toEqual(['b', 'a']);
  });

  it('V3. trùng mã lượt thì không đổi', () => {
    const log = makeLog(['a', 'like']);

    expect(addEntry(log, { placeId: 'b', direction: 'like', eventId: 'e0' })).toBe(log);
  });
});
