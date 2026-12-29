import { ToggleChip } from '../../shared/components/ToggleChip';
import './personalView.css';
import { usePersonalView } from './usePersonalView';

/**
 * Nút lọc "Cá nhân" (P5, P6 PLAN-Y7.md). Bật thì tô kín màu, đậm hơn các nút lọc khác, để người dùng không
 * quên là đang chỉ xem quán của mình.
 */
export function PersonalViewChip(): React.JSX.Element {
  const { isPersonal, toggle } = usePersonalView();
  return (
    <span className={`wtg-personal-chip${isPersonal ? ' wtg-personal-chip--on' : ''}`}>
      <ToggleChip label="Cá nhân" selected={isPersonal} onToggle={toggle} />
    </span>
  );
}
