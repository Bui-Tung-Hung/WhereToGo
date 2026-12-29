import { ActionHint } from '../../shared/components/ActionHint';
import {
  NO_PERSONAL_MESSAGE,
  NO_PERSONAL_TITLE,
  SHOW_ALL_LABEL,
} from '../personal-view/personalText';
import { usePersonalView } from '../personal-view/usePersonalView';
import { cascadeDelay } from './HomeCardLayout';

/**
 * Thẻ đứng vào chỗ của "Hôm nay thử quán này" khi đang xem "Cá nhân" mà chưa có quán nào (P20 PLAN-Y7.md).
 * Cùng khung với `EmptyAreaCard`.
 */
export function NoPersonalCard(): React.JSX.Element {
  const { showAll } = usePersonalView();
  return (
    <div
      className="wtg-home-card wtg-empty-area-card wtg-cascade"
      style={{ animationDelay: cascadeDelay(0) }}
    >
      <p className="wtg-empty-area-card__title">{NO_PERSONAL_TITLE}</p>
      <ActionHint text={NO_PERSONAL_MESSAGE} label={SHOW_ALL_LABEL} onClick={showAll} />
    </div>
  );
}
