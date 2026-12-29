import { createContext } from 'react';
import type { RemovablePlace } from './useRemoveFromPersonal';

export interface PersonalViewContextValue {
  /** Đang chỉ xem quán cá nhân; dùng chung cho mọi trang có quán. */
  isPersonal: boolean;
  toggle: () => void;
  /** Về "Toàn bộ". */
  showAll: () => void;
  /** Gỡ quán khỏi "Cá nhân", có thông báo kèm nút "Hoàn tác". */
  removePlace: (place: RemovablePlace) => void;
}

export const PersonalViewContext = createContext<PersonalViewContextValue | undefined>(undefined);
