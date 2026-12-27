import { useMemo } from 'react';
import type { PlaceWithRelations } from '../places/types';
import { useTags } from '../tags/tagQueries';
import type { Tag } from '../tags/tagRepository';
import { resolvePageFilter, splitByFit, type PageFilter } from './facetFilter';
import { useFacetFilter } from './useFacetFilter';

/** Dùng khi chưa tải xong, giữ một tham chiếu để không tính lại bộ lọc mỗi lần vẽ. */
const NO_TAGS: readonly Tag[] = [];

export interface FitSplit {
  matching: readonly PlaceWithRelations[];
  /** Quán chưa ghi đủ thông tin đang lọc (P24 PLAN-Y8.md). */
  unclear: readonly PlaceWithRelations[];
  /** Phần lựa chọn áp dụng cho trang này. */
  filter: PageFilter;
}

/**
 * Lọc danh sách của một trang theo bộ lọc chung.
 *
 * @param places - Truyền mảng giữ nguyên tham chiếu giữa các lần vẽ (`useMemo`).
 * @param categoryId - Nhóm của trang; `null` là mọi nhóm.
 */
export function useFitSplit(
  places: readonly PlaceWithRelations[],
  categoryId: string | null,
): FitSplit {
  const { selection, now } = useFacetFilter();
  const { data: tags = NO_TAGS } = useTags();
  const filter = useMemo(
    () => resolvePageFilter(selection, tags, categoryId),
    [selection, tags, categoryId],
  );
  return useMemo(() => ({ ...splitByFit(places, filter, now), filter }), [places, filter, now]);
}
