import { useContext } from 'react';
import { PersonalViewContext, type PersonalViewContextValue } from './personalViewContext';

/**
 * Đọc lựa chọn Toàn bộ / Cá nhân và các thao tác của nó.
 *
 * @throws {Error} Khi gọi bên ngoài `<PersonalViewProvider>`.
 */
export function usePersonalView(): PersonalViewContextValue {
  const context = useContext(PersonalViewContext);
  if (!context) {
    throw new Error('usePersonalView phải được dùng bên trong PersonalViewProvider');
  }
  return context;
}
