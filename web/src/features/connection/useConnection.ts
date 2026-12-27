import { useContext } from 'react';
import { ConnectionContext, type ConnectionContextValue } from './connectionContext';

/**
 * Đọc tình trạng kết nối (bình thường, mất mạng, máy chủ nghỉ) và hàm kiểm lại.
 *
 * @throws {Error} Khi gọi bên ngoài `<ConnectionProvider>`.
 */
export function useConnection(): ConnectionContextValue {
  const context = useContext(ConnectionContext);
  if (!context) {
    throw new Error('useConnection phải được dùng bên trong ConnectionProvider');
  }
  return context;
}
