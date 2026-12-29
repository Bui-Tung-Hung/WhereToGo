import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  applyPlacePatch,
  getCachedPlace,
  withCounts,
  type CountChange,
} from '../places/placeCache';
import { deleteSwipeEvent, insertSwipeEvent } from './swipeRepository';

/** Tham số chung cho `useRecordSwipe` và `useUndoSwipe`. */
export interface SwipeVariables {
  /** Id của dòng `swipe_events` (sinh ở client khi vuốt). */
  eventId: string;
  placeId: string;
  /** Điểm của lượt vuốt: +1 = Hứng thú, −1 = Bỏ qua. */
  delta: 1 | -1;
}

/**
 * Đổi điểm và số lượt thả tim trong bộ nhớ tạm.
 *
 * @returns Thay đổi ngược lại, dùng khi ghi lỗi; `undefined` khi quán không có trong bộ nhớ tạm. Tính theo
 *   lượng thực sự đã đổi: số lượt thả tim đang 0 mà trừ thì không đổi gì, nên trả lại cũng không cộng.
 */
function changeCounts(
  queryClient: QueryClient,
  placeId: string,
  change: CountChange,
): CountChange | undefined {
  const before = getCachedPlace(queryClient, placeId);
  if (!before) {
    return undefined;
  }
  applyPlacePatch(queryClient, placeId, (place) => withCounts(place, change));
  return {
    score: -change.score,
    likes: before.likeCount - withCounts(before, change).likeCount,
  };
}

/** Trả lại những gì {@link changeCounts} đã đổi. */
function revertCounts(
  queryClient: QueryClient,
  placeId: string,
  reverse: CountChange | undefined,
): void {
  if (reverse) {
    applyPlacePatch(queryClient, placeId, (place) => withCounts(place, reverse));
  }
}

/**
 * Ghi một lượt vuốt với cập nhật lạc quan điểm hứng thú và số lượt thả tim (P2 PLAN-Y7.md); lỗi thì trả
 * lại đúng phần đã đổi. "Bỏ qua" chỉ trừ điểm, không trừ lượt thả tim. Không tải lại cả danh sách.
 * `networkMode: 'always'` để lỗi offline ném ngay (`OfflineError`).
 *
 * @param onFailed - Gọi với `eventId` khi không ghi được, kể cả khi component đã gỡ (bộ thẻ dựng lại
 *   trong lúc đang ghi); hàm truyền cho `mutate` thì không chạy trong trường hợp đó.
 */
export function useRecordSwipe(onFailed: (eventId: string) => void) {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, SwipeVariables, CountChange | undefined>({
    networkMode: 'always',
    mutationFn: ({ eventId, placeId, delta }) => insertSwipeEvent({ id: eventId, placeId, delta }),
    onMutate: ({ placeId, delta }) =>
      changeCounts(queryClient, placeId, { score: delta, likes: delta === 1 ? 1 : 0 }),
    onError: (_error, { eventId, placeId }, reverse) => {
      revertCounts(queryClient, placeId, reverse);
      onFailed(eventId);
    },
  });
}

/**
 * Hoàn tác một lượt vuốt (xoá dòng `swipe_events`) với cập nhật lạc quan: trả lại điểm, và bớt một lượt thả
 * tim nếu lượt đó là thả tim. Lỗi và `networkMode` như {@link useRecordSwipe}.
 *
 * @param onUndone - Gọi với `eventId` khi đã hoàn tác xong, kể cả khi component đã gỡ.
 */
export function useUndoSwipe(onUndone: (eventId: string) => void) {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, SwipeVariables, CountChange | undefined>({
    networkMode: 'always',
    mutationFn: ({ eventId }) => deleteSwipeEvent(eventId),
    onMutate: ({ placeId, delta }) =>
      changeCounts(queryClient, placeId, { score: -delta, likes: delta === 1 ? -1 : 0 }),
    onSuccess: (_data, { eventId }) => onUndone(eventId),
    onError: (_error, { placeId }, reverse) => revertCounts(queryClient, placeId, reverse),
  });
}
