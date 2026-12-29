import { personOutline } from 'ionicons/icons';
import { EmptyState } from '../../shared/components/EmptyState';
import { NO_PERSONAL_MESSAGE, NO_PERSONAL_TITLE, SHOW_ALL_LABEL } from './personalText';
import { usePersonalView } from './usePersonalView';

/** Trạng thái trống khi đang xem "Cá nhân" mà chưa có quán nào (P20 PLAN-Y7.md). */
export function NoPersonalPlaces(): React.JSX.Element {
  const { showAll } = usePersonalView();
  return (
    <EmptyState
      icon={personOutline}
      title={NO_PERSONAL_TITLE}
      message={NO_PERSONAL_MESSAGE}
      action={{ label: SHOW_ALL_LABEL, onClick: showAll }}
    />
  );
}
