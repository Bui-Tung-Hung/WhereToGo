import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invalidatePlaceData } from '../places/placeDataInvalidation';
import { QUERY_KEYS } from '../places/queryKeys';
import { listDeletedPlaces, listPendingPlaces } from './reviewRepository';
import { runReviewAction, type ReviewAction } from './reviewService';

/** Quán mới chờ duyệt của mọi người (hàng chờ duyệt; chỉ bật cho manager/admin). */
export function usePendingPlaces(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.pendingPlaces,
    queryFn: listPendingPlaces,
    enabled: options?.enabled ?? true,
  });
}

/** Quán đã xoá mềm (chỉ manager/admin). */
export function useDeletedPlaces() {
  return useQuery({ queryKey: QUERY_KEYS.deletedPlaces, queryFn: listDeletedPlaces });
}

/** Biến của `useReviewAction`: quán và việc cần chạy. */
export interface ReviewActionVariables {
  placeId: string;
  action: ReviewAction;
}

/**
 * Chạy một việc duyệt (duyệt, từ chối, gửi duyệt lại, khôi phục); thành công thì làm mới dữ liệu
 * quán (`invalidatePlaceData`).
 */
export function useReviewAction() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, ReviewActionVariables>({
    mutationFn: ({ placeId, action }) => runReviewAction(placeId, action),
    onSuccess: () => invalidatePlaceData(queryClient),
  });
}
