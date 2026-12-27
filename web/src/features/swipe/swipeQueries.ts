import { useMutation, useQueryClient } from '@tanstack/react-query';
import { applyPlacePatch, withInterestDelta } from '../places/placeCache';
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
 * Ghi một lượt vuốt với cập nhật lạc quan điểm hứng thú; lỗi thì vá ngược lại. Không tải lại cả
 * danh sách. `networkMode: 'always'` để lỗi offline ném ngay (`OfflineError`).
 *
 * @param onFailed - Gọi với `eventId` khi không ghi được, kể cả khi component đã gỡ (bộ thẻ dựng lại
 *   trong lúc đang ghi); hàm truyền cho `mutate` thì không chạy trong trường hợp đó.
 */
export function useRecordSwipe(onFailed: (eventId: string) => void) {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, SwipeVariables>({
    networkMode: 'always',
    mutationFn: ({ eventId, placeId, delta }) => insertSwipeEvent({ id: eventId, placeId, delta }),
    onMutate: ({ placeId, delta }) => {
      applyPlacePatch(queryClient, placeId, (place) => withInterestDelta(place, delta));
    },
    onError: (_error, { eventId, placeId, delta }) => {
      applyPlacePatch(queryClient, placeId, (place) => withInterestDelta(place, -delta));
      onFailed(eventId);
    },
  });
}

/**
 * Hoàn tác một lượt vuốt (xoá dòng `swipe_events`) với cập nhật lạc quan −delta; lỗi thì vá
 * lại +delta. `networkMode: 'always'` như {@link useRecordSwipe}.
 *
 * @param onUndone - Gọi với `eventId` khi đã hoàn tác xong, kể cả khi component đã gỡ.
 */
export function useUndoSwipe(onUndone: (eventId: string) => void) {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, SwipeVariables>({
    networkMode: 'always',
    mutationFn: ({ eventId }) => deleteSwipeEvent(eventId),
    onMutate: ({ placeId, delta }) => {
      applyPlacePatch(queryClient, placeId, (place) => withInterestDelta(place, -delta));
    },
    onSuccess: (_data, { eventId }) => onUndone(eventId),
    onError: (_error, { placeId, delta }) => {
      applyPlacePatch(queryClient, placeId, (place) => withInterestDelta(place, delta));
    },
  });
}
