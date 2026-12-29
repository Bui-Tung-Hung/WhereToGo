import { IonButton } from '@ionic/react';
import { albumsOutline, mapOutline, searchOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../shared/components/EmptyState';
import { NoPersonalPlaces } from '../personal-view/NoPersonalPlaces';
import { PersonalViewHint } from '../personal-view/PersonalViewHint';
import { EmptyArea } from '../place-scope/EmptyArea';
import { FartherPlaces } from '../place-scope/FartherPlaces';
import type { NextLayer } from '../place-scope/placeScope';
import type { PlaceWithRelations } from '../places/types';
import { LikedPlaceList } from './LikedPlaceList';
import type { EmptyDeckReason } from './swipeDeck';

export interface SwipeEmptyStateProps {
  /**
   * `no-places`: user chưa có quán nào; `no-personal`: đang xem "Cá nhân" mà chưa có quán nào; `no-area`: có quán khớp bộ lọc nhưng đều ở ngoài khu vực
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
  /** "Bỏ lọc" (dùng ở `no-area` và `no-match`); `null` khi không lọc gì. */
  onClearFilter: (() => void) | null;
  /** Các quán vừa thích; có quán thì `finished` hiện danh sách này. */
  likedPlaces: readonly PlaceWithRelations[];
  /** Mở bảng trượt lên của một quán. */
  onOpenInfo: (placeId: string) => void;
}

/**
 * Trạng thái rỗng của trang vuốt thẻ, đặt vào chỗ của chồng thẻ (mục 6.5 PLAN-UI-1.md), kèm "Tìm xa
 * thêm" khi còn quán ở ngoài khu vực (P25 PLAN-Y2.md). Hết thẻ mà đã thích quán nào thì hiện danh sách
 * các quán đó (P11 PLAN-Y11.md). Đang xem "Cá nhân" thì có thêm nút "Xem toàn bộ" (P20, P21 PLAN-Y7.md).
 */
export function SwipeEmptyState({
  kind,
  isOnline,
  nextLayer,
  onExpand,
  onRestart,
  onClearFilter,
  likedPlaces,
  onOpenInfo,
}: SwipeEmptyStateProps): React.JSX.Element {
  const navigate = useNavigate();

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
      case 'no-personal':
        return <NoPersonalPlaces />;
      case 'no-area':
        return <EmptyArea nextLayer={nextLayer} onClearFilter={onClearFilter} />;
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

  if (kind === 'finished' && likedPlaces.length > 0) {
    return (
      <div className="wtg-swipe-finished">
        <h2 className="wtg-heading">Đã xem hết</h2>
        <p className="wtg-swipe-finished__intro">Bạn đã thích {likedPlaces.length} quán:</p>
        <LikedPlaceList places={likedPlaces} onOpenInfo={onOpenInfo} />
        <IonButton className="wtg-tap-target" expand="block" fill="outline" onClick={onRestart}>
          Xem lại từ đầu
        </IonButton>
        <FartherPlaces nextLayer={nextLayer} onExpand={onExpand} />
        <PersonalViewHint />
      </div>
    );
  }

  return (
    <div className="wtg-swipe-empty">
      {renderState()}
      {(kind === 'no-area' || kind === 'finished') && (
        <FartherPlaces nextLayer={nextLayer} onExpand={onExpand} />
      )}
      {kind !== 'no-places' && kind !== 'no-personal' && <PersonalViewHint />}
    </div>
  );
}
