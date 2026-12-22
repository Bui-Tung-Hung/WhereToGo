import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invalidatePlaceData } from '../places/placeDataInvalidation';
import { QUERY_KEYS } from '../places/queryKeys';
import { getPlaceVersion, listPlaceVersions } from './versionRepository';
import { restorePlaceVersion } from './versionService';

/** Các phiên bản của một quán, mới nhất trước (chỉ manager/admin đọc được). */
export function usePlaceVersions(placeId: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.placeVersions(placeId),
    queryFn: () => listPlaceVersions(placeId),
    enabled: options?.enabled ?? true,
  });
}

/** Một phiên bản kèm ảnh chụp. Phiên bản không đổi sau khi tạo. */
export function usePlaceVersion(versionId: string) {
  return useQuery({
    queryKey: QUERY_KEYS.version(versionId),
    queryFn: () => getPlaceVersion(versionId),
  });
}

/** Biến của `useRestorePlaceVersion`. */
export interface RestorePlaceVersionVariables {
  versionId: string;
}

/** Khôi phục quán về một phiên bản; thành công thì làm mới dữ liệu quán (`invalidatePlaceData`). */
export function useRestorePlaceVersion() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, RestorePlaceVersionVariables>({
    mutationFn: ({ versionId }) => restorePlaceVersion(versionId),
    onSuccess: () => invalidatePlaceData(queryClient),
  });
}
