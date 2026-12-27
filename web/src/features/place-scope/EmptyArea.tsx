import { locationOutline } from 'ionicons/icons';
import { EmptyState } from '../../shared/components/EmptyState';
import { emptyScopeTitle, type NextLayer } from './placeScope';
import { usePlaceScope } from './usePlaceScope';

export interface EmptyAreaProps {
  /** Lớp gần nhất có thêm quán của trang; `null` thì câu báo không nhắc tìm xa hơn. */
  nextLayer: NextLayer | null;
  /** "Bỏ lọc"; `null` khi trang không lọc gì. */
  onClearFilter: (() => void) | null;
}

/**
 * Câu báo khi khu vực đang xem không có quán nào, dùng chung cho danh sách và trang Vuốt. Đang lọc thì
 * có nút "Bỏ lọc" (P39 PLAN-Y8.md). Nơi gọi tự đặt "Tìm xa thêm" (`FartherPlaces`) bên dưới.
 */
export function EmptyArea({ nextLayer, onClearFilter }: EmptyAreaProps): React.JSX.Element {
  const { scope, openPicker } = usePlaceScope();
  const title = emptyScopeTitle(scope);

  if (onClearFilter !== null) {
    return (
      <EmptyState
        icon={locationOutline}
        title={title}
        message={
          nextLayer ? 'Thử bỏ lọc, tìm xa hơn, hoặc đổi nơi xem.' : 'Thử bỏ lọc, hoặc đổi nơi xem.'
        }
        action={{ label: 'Bỏ lọc', onClick: onClearFilter }}
      />
    );
  }
  return (
    <EmptyState
      icon={locationOutline}
      title={title}
      message={nextLayer ? 'Thử tìm xa hơn, hoặc đổi nơi xem.' : 'Thử đổi nơi xem.'}
      action={nextLayer ? undefined : { label: 'Đổi nơi xem', onClick: openPicker }}
    />
  );
}
