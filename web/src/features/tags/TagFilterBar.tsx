import { ToggleChip } from '../../shared/components/ToggleChip';
import { toggleId } from '../../shared/lists/idLists';
import { useTags } from './tagQueries';

export interface TagFilterBarProps {
  /** Id các Mục đích đang được chọn để lọc. */
  selected: string[];
  onChange: (tagIds: string[]) => void;
}

/**
 * Hàng Mục đích cuộn ngang để lọc danh sách địa điểm, chọn nhiều (kiểu HOẶC — D19 PLAN.md). Các
 * tầng khác chờ bộ lọc mới ở chặng B (P18 PLAN-Y8.md). Không hiện gì khi chưa có Mục đích nào.
 */
export function TagFilterBar({ selected, onChange }: TagFilterBarProps): React.JSX.Element | null {
  const { data: tags = [] } = useTags();
  const purposes = tags.filter((tag) => tag.facet === 'purpose');

  if (purposes.length === 0) {
    return null;
  }

  return (
    <div className="wtg-chip-row">
      {purposes.map((tag) => (
        <ToggleChip
          key={tag.id}
          label={tag.name}
          selected={selected.includes(tag.id)}
          onToggle={() => onChange(toggleId(selected, tag.id))}
        />
      ))}
    </div>
  );
}
