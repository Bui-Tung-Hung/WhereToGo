import { ActionHint } from '../../shared/components/ActionHint';
import { PERSONAL_ONLY_TEXT, SHOW_ALL_LABEL } from './personalText';
import { usePersonalView } from './usePersonalView';

/**
 * Nhắc ở chỗ trống rằng đang chỉ xem quán cá nhân, kèm nút "Xem toàn bộ" (P21 PLAN-Y7.md). Đang xem toàn
 * bộ thì không hiện gì.
 */
export function PersonalViewHint(): React.JSX.Element | null {
  const { isPersonal, showAll } = usePersonalView();
  return isPersonal ? (
    <ActionHint text={PERSONAL_ONLY_TEXT} label={SHOW_ALL_LABEL} onClick={showAll} />
  ) : null;
}
