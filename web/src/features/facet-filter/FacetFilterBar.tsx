import { closeOutline } from 'ionicons/icons';
import { useState } from 'react';
import { ToggleChip } from '../../shared/components/ToggleChip';
import { groupByFacet } from '../tags/facets';
import { useTags } from '../tags/tagQueries';
import { filterButtonLabel, isFilterActive, pageTags, resolvePageFilter } from './facetFilter';
import { FacetFilterSheet, type FilterPanel } from './FacetFilterSheet';
import { useFacetFilter } from './useFacetFilter';

export interface FacetFilterBarProps {
  /** Nhóm của trang: chỉ hiện tầng và lựa chọn của nhóm này; `null` là mọi nhóm (P22, P23). */
  categoryId: string | null;
}

/**
 * Hàng nút lọc cuộn ngang (P19–P23 PLAN-Y8.md): mỗi tầng một nút, rồi Giá, "Đang mở" và "Bỏ lọc". Lựa
 * chọn dùng chung cho mọi trang có hàng này.
 */
export function FacetFilterBar({ categoryId }: FacetFilterBarProps): React.JSX.Element {
  const { selection, toggleOpenNow, clearAll } = useFacetFilter();
  const { data: tags = [] } = useTags();
  const [openPanel, setOpenPanel] = useState<FilterPanel | null>(null);

  const groups = groupByFacet(pageTags(tags, categoryId));
  const { priceSegment, isOpenNow } = selection;

  return (
    <>
      <div className="wtg-chip-row">
        {groups.map((group) => {
          const selectedNames = group.tags
            .filter((tag) => selection.tagIds.includes(tag.id))
            .map((tag) => tag.name);
          return (
            <ToggleChip
              key={group.facet.id}
              label={filterButtonLabel(group.facet.label, selectedNames)}
              selected={selectedNames.length > 0}
              onToggle={() => setOpenPanel(group.facet.id)}
            />
          );
        })}
        <ToggleChip
          label={filterButtonLabel('Giá', priceSegment ? [priceSegment.label] : [])}
          selected={priceSegment !== null}
          onToggle={() => setOpenPanel('price')}
        />
        <ToggleChip label="Đang mở" selected={isOpenNow} onToggle={toggleOpenNow} />
        {isFilterActive(resolvePageFilter(selection, tags, categoryId)) && (
          <ToggleChip label="Bỏ lọc" icon={closeOutline} selected={false} onToggle={clearAll} />
        )}
      </div>
      <FacetFilterSheet panel={openPanel} groups={groups} onClose={() => setOpenPanel(null)} />
    </>
  );
}
