import { describe, expect, it } from 'vitest';
import {
  applySwipe,
  createDeck,
  holdDeck,
  lastEntry,
  remainingCount,
  revertEntry,
  upcomingIds,
  type DeckSource,
} from './swipeDeck';

const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

describe('createDeck', () => {
  it('cùng tập id và cùng seed cho cùng thứ tự, bất kể thứ tự đầu vào', () => {
    const first = createDeck(IDS, 12345);
    const second = createDeck([...IDS].reverse(), 12345);
    expect(second.order).toEqual(first.order);
    expect([...first.order].sort()).toEqual(IDS);
  });

  it('hai seed nguyên khác nhau cho thứ tự khác nhau', () => {
    expect(createDeck(IDS, 1).order).not.toEqual(createDeck(IDS, 2).order);
  });

  it('bắt đầu ở vị trí 0, chưa có lịch sử', () => {
    const deck = createDeck(IDS, 7);
    expect(deck.position).toBe(0);
    expect(deck.history).toEqual([]);
    expect(lastEntry(deck)).toBeNull();
  });
});

describe('createDeck có quán xếp sau', () => {
  const TRAILING = ['t', 'u', 'v', 'w', 'x', 'y'];

  it('L8. quán xếp sau luôn đứng sau mọi quán khớp, và cũng được xáo', () => {
    const orders = [1, 2, 3, 4, 5].map((seed) => createDeck(IDS, seed, TRAILING).order);
    for (const order of orders) {
      expect(order.slice(0, IDS.length).sort()).toEqual(IDS);
      expect(order.slice(IDS.length).sort()).toEqual(TRAILING);
    }
    expect(new Set(orders.map((order) => order.slice(IDS.length).join())).size).toBeGreaterThan(1);
  });

  it('L8. cùng seed cùng thứ tự; không truyền thì thứ tự như cũ', () => {
    const deck = createDeck(IDS, 7, TRAILING);
    expect(createDeck([...IDS].reverse(), 7, [...TRAILING].reverse()).order).toEqual(deck.order);
    expect(deck.order.slice(0, IDS.length)).toEqual(createDeck(IDS, 7).order);
    expect(createDeck(IDS, 12345).order).toEqual(['d', 'a', 'b', 'f', 'e', 'g', 'c', 'h']);
  });
});

describe('holdDeck', () => {
  const FULL: DeckSource = { key: 'k1', matchingIds: ['a'], unclearIds: [], emptyReason: null };
  const EMPTY: DeckSource = {
    key: 'k1',
    matchingIds: [],
    unclearIds: [],
    emptyReason: 'no-match',
  };

  it('L8. đang có thẻ thì giữ, kể cả khi danh sách mới khác hoặc trống', () => {
    expect(holdDeck(FULL, EMPTY)).toBe(FULL);
    expect(holdDeck(FULL, { ...FULL, matchingIds: ['a', 'b'] })).toBe(FULL);
  });

  it('L8. đang trống mà có quán thì lấy bộ mới', () => {
    expect(holdDeck(EMPTY, FULL)).toBe(FULL);
  });

  it('L8. khoá đổi thì lấy bộ mới, kể cả khi danh sách như cũ', () => {
    const reshuffled = { ...FULL, key: 'k2' };
    expect(holdDeck(FULL, reshuffled)).toBe(reshuffled);
    const otherFilter = { ...EMPTY, key: 'k2' };
    expect(holdDeck(FULL, otherFilter)).toBe(otherFilter);
  });

  it('L8. cùng trống: cùng lý do thì giữ, lý do khác thì lấy bộ mới', () => {
    expect(holdDeck(EMPTY, { ...EMPTY })).toBe(EMPTY);
    const outsideArea: DeckSource = { ...EMPTY, emptyReason: 'no-area' };
    expect(holdDeck(EMPTY, outsideArea)).toBe(outsideArea);
  });
});

describe('applySwipe', () => {
  it('đẩy vị trí qua thẻ vừa vuốt và ghi lịch sử', () => {
    const deck = createDeck(IDS, 7);
    const top = deck.order[0] as string;
    const next = applySwipe(deck, top, 'like', 'event-1');
    expect(next.position).toBe(1);
    expect(lastEntry(next)).toEqual({ placeId: top, direction: 'like', eventId: 'event-1' });
  });

  it('bỏ qua eventId trùng', () => {
    const deck = createDeck(IDS, 7);
    const once = applySwipe(deck, deck.order[0] as string, 'like', 'event-1');
    expect(applySwipe(once, deck.order[1] as string, 'skip', 'event-1')).toBe(once);
  });

  it('bỏ qua placeId không thuộc bộ thẻ', () => {
    const deck = createDeck(IDS, 7);
    expect(applySwipe(deck, 'zzz', 'like', 'event-1')).toBe(deck);
  });
});

describe('revertEntry', () => {
  it('gỡ lượt mới nhất và đưa thẻ đó lên lại trên cùng', () => {
    const deck = createDeck(IDS, 7);
    const first = deck.order[0] as string;
    const second = deck.order[1] as string;
    const swiped = applySwipe(applySwipe(deck, first, 'like', 'e1'), second, 'skip', 'e2');
    const reverted = revertEntry(swiped, 'e2');
    expect(reverted.position).toBe(1);
    expect(reverted.history).toHaveLength(1);
    expect(lastEntry(reverted)?.eventId).toBe('e1');
  });

  it('không làm gì khi eventId không phải lượt mới nhất', () => {
    const deck = createDeck(IDS, 7);
    const swiped = applySwipe(
      applySwipe(deck, deck.order[0] as string, 'like', 'e1'),
      deck.order[1] as string,
      'skip',
      'e2',
    );
    expect(revertEntry(swiped, 'e1')).toBe(swiped);
  });
});

describe('upcomingIds và remainingCount', () => {
  it('bỏ id không còn tồn tại và giới hạn số lượng', () => {
    const deck = createDeck(IDS, 7);
    const removed = deck.order[1] as string;
    const available = new Set(IDS.filter((id) => id !== removed));
    const upcoming = upcomingIds(deck, available, 3);
    expect(upcoming).toHaveLength(3);
    expect(upcoming).not.toContain(removed);
    expect(upcoming[0]).toBe(deck.order[0]);
    expect(remainingCount(deck, available)).toBe(IDS.length - 1);
  });

  it('đếm phần còn lại sau khi vuốt', () => {
    const deck = createDeck(IDS, 7);
    const swiped = applySwipe(deck, deck.order[0] as string, 'skip', 'e1');
    expect(remainingCount(swiped, new Set(IDS))).toBe(IDS.length - 1);
  });
});
