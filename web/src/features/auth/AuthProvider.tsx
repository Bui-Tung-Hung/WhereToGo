import type { Session, User } from '@supabase/supabase-js';
import { createContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { logger } from '../../lib/logger';
import { AUTH_STORAGE_KEY, supabase } from '../../lib/supabaseClient';
import { cleanupOrphanPhotos } from '../photos/photoService';
import {
  applyAuthEvent,
  applySessionResult,
  getBrowserStorage,
  initialAuthState,
  readStoredSession,
  type AuthState,
  type AuthStatus,
} from './authBootstrap';

export type { AuthStatus } from './authBootstrap';

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  status: AuthStatus;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Cung cấp trạng thái đăng nhập hiện tại cho toàn app qua React context.
 *
 * Trạng thái đầu lấy từ phiên đã lưu trong localStorage (không chờ mạng), nên
 * app được vẽ ngay cả khi access token đã hết hạn mà mạng hoặc máy chủ không
 * trả lời (P15 PLAN-SELFHOST-1.md). Lỗi mạng khi làm mới token KHÔNG đăng xuất;
 * chỉ sự kiện `SIGNED_OUT` hoặc `getSession()` lỗi không thử lại được mới đăng xuất.
 *
 * Khi `status` chuyển sang `signed_in`: gọi `cleanupOrphanPhotos()` (P33) đúng một lần mỗi lần
 * mở app để xoá file ảnh mồ côi; lỗi chỉ ghi log `warn`. Nhóm và nhãn giờ là bộ chung do admin
 * quản lý nên không còn tạo nhóm, nhãn mặc định ở đây (P22 PLAN-SELFHOST-2A.md).
 */
export function AuthProvider({ children }: AuthProviderProps): React.JSX.Element {
  const [state, setState] = useState<AuthState>(() =>
    initialAuthState(readStoredSession(getBrowserStorage(), AUTH_STORAGE_KEY)),
  );
  const hasRunSignedInTasksRef = useRef(false);
  const { status } = state;

  useEffect(() => {
    let active = true;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) {
        return;
      }
      setState((current) => applySessionResult(current, data.session, error));
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setState((current) => applyAuthEvent(current, event, nextSession));
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Việc chạy một lần mỗi lần mở app, ngay khi vừa xác định đã đăng nhập: dọn file ảnh mồ côi.
  useEffect(() => {
    if (status !== 'signed_in' || hasRunSignedInTasksRef.current) {
      return;
    }
    hasRunSignedInTasksRef.current = true;
    void cleanupOrphanPhotos().catch((error: unknown) => {
      logger.warn('orphan_photo_sweep_failed', {
        message: error instanceof Error ? error.message : String(error),
      });
    });
  }, [status]);

  const value: AuthContextValue = {
    session: state.session,
    user: state.session?.user ?? null,
    status,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
