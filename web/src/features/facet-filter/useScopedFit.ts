import type { NextLayer, ResolvedScope } from '../place-scope/placeScope';
import { useScopedPlaces, type ScopedPlaces } from '../place-scope/useScopedPlaces';
import { isFilterActive } from './facetFilter';
import type { FitSplit } from './useFitSplit';

export interface ScopedFit {
  matching: ScopedPlaces;
  unclear: ScopedPlaces;
  /**
   * Lớp để "Tìm xa thêm" mở tới (P27 PLAN-Y8.md): có thêm quán khớp; hết quán khớp ở ngoài thì có thêm
   * quán chưa rõ.
   */
  nextLayer: NextLayer | null;
}

/**
 * Chia quán khớp và quán chưa rõ theo khu vực đang xem.
 *
 * @param shownScope - Khu vực trang đang hiện, như ở {@link useScopedPlaces}.
 */
export function useScopedFit(
  { matching, unclear, filter }: FitSplit,
  shownScope?: ResolvedScope,
): ScopedFit {
  const scopedMatching = useScopedPlaces(matching, shownScope);
  const scopedUnclear = useScopedPlaces(unclear, shownScope);
  const nextMatch = scopedMatching.nextLayer;
  return {
    matching: scopedMatching,
    unclear: scopedUnclear,
    nextLayer:
      nextMatch && isFilterActive(filter)
        ? { ...nextMatch, isMatch: true }
        : (nextMatch ?? scopedUnclear.nextLayer),
  };
}
