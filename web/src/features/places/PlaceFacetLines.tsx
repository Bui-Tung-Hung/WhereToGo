import { namesByFacet } from '../tags/facets';
import type { Tag } from '../tags/tagRepository';

export interface PlaceFacetLinesProps {
  /** Id các lựa chọn của địa điểm. */
  tagIds: readonly string[];
  /** Mọi lựa chọn hiện có (`useTags`). */
  tags: readonly Tag[];
}

/**
 * Mục "Đặc điểm" của trang chi tiết (mục 3.3 PLAN-Y8.md): mỗi tầng một dòng, ví dụ "Số người: Một
 * mình, Hai người". Tầng trống thì bỏ; quán chưa ghi gì thì không hiện mục.
 */
export function PlaceFacetLines({ tagIds, tags }: PlaceFacetLinesProps): React.JSX.Element | null {
  const lines = namesByFacet(tagIds, tags);
  if (lines.length === 0) {
    return null;
  }
  return (
    <div className="wtg-group" style={{ marginTop: 24 }}>
      <p className="wtg-group-title">Đặc điểm</p>
      {lines.map(({ facet, names }) => (
        <p key={facet.id} style={{ margin: '0 0 4px' }}>
          {facet.label}: {names.join(', ')}
        </p>
      ))}
    </div>
  );
}
