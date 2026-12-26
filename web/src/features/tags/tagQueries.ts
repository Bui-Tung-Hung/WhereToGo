import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '../places/queryKeys';
import { deleteTag, listTags, saveTag } from './tagRepository';
import type { TagInput } from './tagSchema';

/** Mọi lựa chọn của bộ lọc, đã xếp thứ tự (xem `listTags`). */
export function useTags() {
  return useQuery({ queryKey: QUERY_KEYS.tags, queryFn: listTags });
}

/** Làm mới `['tags']` và `['places']` (địa điểm hiển thị tên lựa chọn nên cần làm mới cùng). */
function useInvalidateTags(): () => void {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tags });
    void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.places });
  };
}

/** Tham số cho `useSaveTag`. */
export interface SaveTagVariables {
  /** Id lựa chọn cần sửa; `null` là thêm mới. */
  id: string | null;
  input: TagInput;
}

/** Thêm hoặc sửa một lựa chọn. */
export function useSaveTag() {
  const invalidate = useInvalidateTags();
  return useMutation<void, unknown, SaveTagVariables>({
    mutationFn: ({ id, input }) => saveTag(id, input),
    onSuccess: invalidate,
  });
}

/** Xoá một lựa chọn. */
export function useDeleteTag() {
  const invalidate = useInvalidateTags();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => deleteTag(id),
    onSuccess: invalidate,
  });
}
