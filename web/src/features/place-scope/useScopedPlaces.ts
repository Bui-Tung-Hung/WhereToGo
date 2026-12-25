import { useMemo } from 'react';
import type { PlaceWithRelations } from '../places/types';
import {
  findNextLayer,
  splitByScope,
  type NextLayer,
  type ResolvedScope,
  type ScopeSplit,
} from './placeScope';
import { usePlaceScope } from './usePlaceScope';

export interface ScopedPlaces extends ScopeSplit<PlaceWithRelations> {
  /** Lớp gần nhất có thêm quán (P5); `null` khi không xem "gần" hoặc không còn quán ở ngoài. */
  nextLayer: NextLayer | null;
}

/**
 * Chia danh sách của một trang theo khu vực đang xem.
 *
 * @param places - Danh sách đã qua bộ lọc của trang, để "Tìm xa thêm" chỉ mở tới lớp có quán khớp
 *   bộ lọc đó. Truyền mảng giữ nguyên tham chiếu giữa các lần vẽ (`useMemo`).
 * @param shownScope - Khu vực trang đang hiện, khi trang giữ khu vực riêng (`holdScope`). Không truyền
 *   thì theo khu vực chung.
 */
export function useScopedPlaces(
  places: readonly PlaceWithRelations[],
  shownScope?: ResolvedScope,
): ScopedPlaces {
  const { scope: sharedScope, provinces } = usePlaceScope();
  const scope = shownScope ?? sharedScope;
  return useMemo(() => {
    const split = splitByScope(places, scope, provinces);
    return {
      ...split,
      nextLayer: scope.kind === 'near' ? findNextLayer(split.outside, scope.origin) : null,
    };
  }, [places, scope, provinces]);
}
