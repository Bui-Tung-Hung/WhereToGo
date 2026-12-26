import { ToggleChip } from '../../shared/components/ToggleChip';
import type { Tag } from './tagRepository';

export interface TagChipsProps {
  tags: readonly Tag[];
  /** Id các lựa chọn đang bật. */
  selected: readonly string[];
  onToggle: (tagId: string) => void;
}

/** Dãy nút bật/tắt cho một danh sách lựa chọn, tự xuống dòng. */
export function TagChips({ tags, selected, onToggle }: TagChipsProps): React.JSX.Element {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {tags.map((tag) => (
        <ToggleChip
          key={tag.id}
          label={tag.name}
          selected={selected.includes(tag.id)}
          onToggle={() => onToggle(tag.id)}
        />
      ))}
    </div>
  );
}
