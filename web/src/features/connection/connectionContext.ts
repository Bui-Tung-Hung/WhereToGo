import { createContext } from 'react';
import type { ConnectionStatus } from './checkConnection';

export interface ConnectionContextValue {
  /** Tình trạng ở lần kiểm gần nhất. */
  status: ConnectionStatus;
  /** Kiểm lại ngay và trả tình trạng mới; đang kiểm dở thì chờ luôn lần đó. Không bao giờ ném lỗi. */
  recheck: () => Promise<ConnectionStatus>;
}

export const ConnectionContext = createContext<ConnectionContextValue | undefined>(undefined);
