import { useMemo } from 'react';
import { useAuth } from '../auth/useAuth';
import type { PlaceWithRelations } from '../places/types';
import { isPersonal as isPersonalPlace } from './personalMarks';
import { usePersonalView } from './usePersonalView';

/**
 * Danh sách quán theo lựa chọn Toàn bộ / Cá nhân (P8 PLAN-Y7.md). Xem toàn bộ thì trả đúng mảng nhận vào,
 * nên nơi gọi tính lại theo mảng này không phải làm thừa.
 */
export function useViewedPlaces(
  places: readonly PlaceWithRelations[],
): readonly PlaceWithRelations[] {
  const userId = useAuth().user?.id ?? null;
  const { isPersonal } = usePersonalView();
  return useMemo(
    () => (isPersonal ? places.filter((place) => isPersonalPlace(place, userId)) : places),
    [places, isPersonal, userId],
  );
}
