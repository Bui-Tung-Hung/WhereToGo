import { albumsOutline, locationOutline, mapOutline, searchOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../shared/components/EmptyState';
import { FartherPlaces } from '../place-scope/FartherPlaces';
import { emptyScopeTitle, type NextLayer } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import type { EmptyDeckReason } from './swipeDeck';

export interface SwipeEmptyStateProps {
  /**
   * `no-places`: user chưa có quán nào; `no-area`: có quán khớp bộ lọc nhưng đều ở ngoài khu vực
   * đang xem; `no-match`: bộ lọc không khớp quán nào; `finished`: đã vuốt hết bộ thẻ.
   */
  kind: EmptyDeckReason | 'finished';
  isOnline: boolean;
  /** Lớp gần nhất có thêm quán khớp bộ lọc (dùng ở `no-area` và `finished`). */
  nextLayer: NextLayer | null;
  /** "Tìm xa thêm" tới hết lớp `layer`. */
  onExpand: (layer: number) => void;
  /** Xáo lại bộ thẻ từ đầu (chỉ dùng ở `finished`). */
  onRestart: () => void;
  /** "Bỏ lọc" (chỉ dùng ở `no-match`); `null` khi không lọc gì. */
  onClearFilter: (() => void) | null;
}

/**
 * Trạng thái rỗng của trang vuốt thẻ, đặt vào chỗ của chồng thẻ (mục 6.5 PLAN-UI-1.md), kèm "Tìm xa
 * thêm" khi còn quán ở ngoài khu vực (P25 PLAN-Y2.md).
 */
export function SwipeEmptyState({
  kind,
  isOnline,
  nextLayer,
  onExpand,
  onRestart,
  onClearFilter,
}: SwipeEmptyStateProps): React.JSX.Element {
  const navigate = useNavigate();
  const { scope, openPicker } = usePlaceScope();

  function renderState(): React.JSX.Element {
    switch (kind) {
      case 'no-places':
        return (
          <EmptyState
            icon={mapOutline}
            title="Chưa có địa điểm nào"
            message="Bắt đầu lưu lại những nơi bạn muốn nhớ."
            action={
              isOnline
                ? { label: 'Thêm địa điểm', onClick: () => navigate('/places/new') }
                : undefined
            }
          />
        );
      case 'no-area':
        return (
          <EmptyState
            icon={locationOutline}
            title={emptyScopeTitle(scope)}
            message={nextLayer ? 'Thử tìm xa hơn, hoặc đổi nơi xem.' : 'Thử đổi nơi xem.'}
            action={nextLayer ? undefined : { label: 'Đổi nơi xem', onClick: openPicker }}
          />
        );
      case 'no-match':
        return (
          <EmptyState
            icon={searchOutline}
            title="Không có địa điểm nào khớp bộ lọc"
            message="Thử chọn nhóm khác hoặc bớt bộ lọc."
            action={onClearFilter ? { label: 'Bỏ lọc', onClick: onClearFilter } : undefined}
          />
        );
      case 'finished':
        return (
          <EmptyState
            icon={albumsOutline}
            title="Đã xem hết"
            message="Bạn đã xem hết các địa điểm trong bộ lọc này."
            action={{ label: 'Xem lại từ đầu', onClick: onRestart }}
          />
        );
    }
  }

  return (
    <div className="wtg-swipe-empty">
      {renderState()}
      {(kind === 'no-area' || kind === 'finished') && (
        <FartherPlaces nextLayer={nextLayer} onExpand={onExpand} />
      )}
    </div>
  );
}
