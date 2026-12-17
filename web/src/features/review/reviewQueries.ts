import { useMutation, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '../places/queryKeys';
import { runReviewAction, type ReviewAction } from './reviewService';

/** Biến của `useReviewAction`: quán và việc cần chạy. */
export interface ReviewActionVariables {
  placeId: string;
  action: ReviewAction;
}

/**
 * Chạy một việc duyệt (duyệt, từ chối, gửi duyệt lại, khôi phục); thành công thì làm mới
 * `['places']` và `['places', placeId]`.
 */
export function useReviewAction() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, ReviewActionVariables>({
    mutationFn: ({ placeId, action }) => runReviewAction(placeId, action),
    onSuccess: (_data, { placeId }) => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.places });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.place(placeId) });
    },
  });
}
