import { useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/useAuth';
import { PersonalViewContext, type PersonalViewContextValue } from './personalViewContext';
import { readPersonalView, savePersonalView } from './personalViewStorage';
import { useRemoveFromPersonal } from './useRemoveFromPersonal';

export interface PersonalViewProviderProps {
  children: ReactNode;
}

/** Lựa chọn kèm tài khoản đã chọn. */
interface OwnedView {
  userId: string | null;
  isPersonal: boolean;
}

/** Lựa chọn lần trước của tài khoản; chưa đăng nhập thì xem toàn bộ. */
function restoreView(userId: string | null): OwnedView {
  return { userId, isPersonal: userId !== null && readPersonalView(userId) };
}

/**
 * Giữ lựa chọn Toàn bộ / Cá nhân cho cả app và nhớ trên máy theo từng tài khoản (P7 PLAN-Y7.md): đổi tài
 * khoản thì theo lựa chọn của tài khoản mới. Việc gỡ quán cũng đặt ở đây để cả app chỉ có một thông báo
 * "Hoàn tác" (P17).
 */
export function PersonalViewProvider({ children }: PersonalViewProviderProps): React.JSX.Element {
  const userId = useAuth().user?.id ?? null;
  const [owned, setOwned] = useState<OwnedView>(() => restoreView(userId));
  if (owned.userId !== userId) {
    setOwned(restoreView(userId));
  }
  const { isPersonal } = owned;
  const removePlace = useRemoveFromPersonal();

  const value = useMemo<PersonalViewContextValue>(() => {
    function choose(next: boolean): void {
      if (userId === null) {
        return;
      }
      savePersonalView(userId, next);
      setOwned({ userId, isPersonal: next });
    }
    return {
      isPersonal,
      toggle: () => choose(!isPersonal),
      showAll: () => choose(false),
      removePlace,
    };
  }, [userId, isPersonal, removePlace]);

  return <PersonalViewContext.Provider value={value}>{children}</PersonalViewContext.Provider>;
}
