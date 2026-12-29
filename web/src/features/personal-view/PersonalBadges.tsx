import { IonBadge, IonIcon } from '@ionic/react';
import { heart, star } from 'ionicons/icons';
import type { PersonalMark } from './personalMarks';
import './personalView.css';

export interface PersonalBadgesProps {
  marks: readonly PersonalMark[];
}

/** Chữ, biểu tượng và màu của từng nhãn (P12 PLAN-Y7.md). */
const BADGES: Record<PersonalMark, { label: string; icon: string | null; color: string }> = {
  own: { label: 'Tôi đăng', icon: null, color: 'light' },
  starred: { label: 'Yêu thích', icon: star, color: 'primary' },
  liked: { label: 'Đã thả tim', icon: heart, color: 'primary' },
};

/** Các nhãn cho biết vì sao quán nằm trong "Cá nhân". */
export function PersonalBadges({ marks }: PersonalBadgesProps): React.JSX.Element {
  return (
    <>
      {marks.map((mark) => {
        const { label, icon, color } = BADGES[mark];
        return (
          <IonBadge key={mark} className="wtg-personal-badge" color={color}>
            {icon && <IonIcon icon={icon} aria-hidden="true" />}
            {label}
          </IonBadge>
        );
      })}
    </>
  );
}
