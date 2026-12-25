import { useContext } from 'react';
import { PlaceScopeContext, type PlaceScopeContextValue } from './placeScopeContext';

/**
 * Đọc khu vực đang xem, vị trí người dùng và các thao tác đổi khu vực.
 *
 * @throws {Error} Khi gọi bên ngoài `<PlaceScopeProvider>`.
 */
export function usePlaceScope(): PlaceScopeContextValue {
  const context = useContext(PlaceScopeContext);
  if (!context) {
    throw new Error('usePlaceScope phải được dùng bên trong PlaceScopeProvider');
  }
  return context;
}
