import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useNow } from '../../shared/hooks/useNow';
import { toggleId } from '../../shared/lists/idLists';
import { useAuth } from '../auth/useAuth';
import { EMPTY_SELECTION, type FilterSelection } from './facetFilter';
import { FacetFilterContext, type FacetFilterContextValue } from './facetFilterContext';

export interface FacetFilterProviderProps {
  children: ReactNode;
}

/** Lựa chọn kèm tài khoản đã chọn. */
interface OwnedSelection {
  userId: string | null;
  selection: FilterSelection;
}

/**
 * Giữ lựa chọn của bộ lọc cho cả app (P31 PLAN-Y8.md): chỉ trong bộ nhớ, nên tắt hẳn app là hết. Đổi
 * tài khoản hoặc đăng xuất thì xoá ngay, đăng nhập lại cũng bắt đầu từ trống.
 */
export function FacetFilterProvider({ children }: FacetFilterProviderProps): React.JSX.Element {
  const userId = useAuth().user?.id ?? null;
  const [owned, setOwned] = useState<OwnedSelection>({ userId, selection: EMPTY_SELECTION });
  if (owned.userId !== userId) {
    setOwned({ userId, selection: EMPTY_SELECTION });
  }
  const { selection } = owned;
  const { now, refresh } = useNow(selection.isOpenNow);

  const updateSelection = useCallback(
    (change: (current: FilterSelection) => Partial<FilterSelection>): void => {
      setOwned((current) => ({
        userId: current.userId,
        selection: { ...current.selection, ...change(current.selection) },
      }));
    },
    [],
  );

  const value = useMemo<FacetFilterContextValue>(
    () => ({
      selection,
      now,
      toggleTag: (tagId) => updateSelection(({ tagIds }) => ({ tagIds: toggleId(tagIds, tagId) })),
      clearTags: (cleared) =>
        updateSelection(({ tagIds }) => ({
          tagIds: tagIds.filter((tagId) => !cleared.includes(tagId)),
        })),
      choosePrice: (priceSegment) => updateSelection(() => ({ priceSegment })),
      toggleOpenNow: () => {
        refresh();
        updateSelection(({ isOpenNow }) => ({ isOpenNow: !isOpenNow }));
      },
      clearAll: () => updateSelection(() => EMPTY_SELECTION),
    }),
    [selection, now, updateSelection, refresh],
  );

  return <FacetFilterContext.Provider value={value}>{children}</FacetFilterContext.Provider>;
}
