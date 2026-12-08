import { isAuthRetryableFetchError, type AuthChangeEvent, type Session } from '@supabase/supabase-js';

/**
 * Các hàm thuần quyết định trạng thái đăng nhập lúc mở app (P15 PLAN-SELFHOST-1.md).
 * Không gọi mạng: app được vẽ ngay từ phiên đã lưu, để không còn màn hình đen
 * khi access token đã hết hạn mà mạng hoặc máy chủ không trả lời.
 */

export type AuthStatus = 'loading' | 'signed_in' | 'signed_out';

export interface AuthState {
  session: Session | null;
  status: AuthStatus;
}

/**
 * `window.localStorage`, hoặc `undefined` nếu trình duyệt chặn truy cập
 * (chế độ riêng tư, trang bị chặn lưu dữ liệu).
 */
export function getBrowserStorage(): Pick<Storage, 'getItem'> | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** Kiểm tra giá trị là object có thuộc tính dạng chuỗi tên `key`. */
function hasStringProperty(value: unknown, key: string): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>)[key] === 'string'
  );
}

/**
 * Đọc phiên supabase-js đã lưu trong storage, không gọi mạng.
 *
 * Chỉ trả về khi dữ liệu có `access_token` (chuỗi khác rỗng), `refresh_token`
 * (chuỗi) và `user.id` (chuỗi). Mọi trường hợp khác (chưa có, JSON hỏng,
 * `getItem` ném lỗi, không có storage) trả `null` — đây là đọc thử, `null` là
 * kết quả hợp lệ nên không ghi log.
 *
 * @param storage - Nơi đọc (thường là `getBrowserStorage()`), có thể `undefined`.
 * @param key - Khoá lưu phiên (`AUTH_STORAGE_KEY`).
 */
export function readStoredSession(
  storage: Pick<Storage, 'getItem'> | undefined,
  key: string,
): Session | null {
  if (!storage) {
    return null;
  }
  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!hasStringProperty(parsed, 'access_token') || !hasStringProperty(parsed, 'refresh_token')) {
      return null;
    }
    const candidate = parsed as { access_token: string; user?: unknown };
    if (candidate.access_token.length === 0 || !hasStringProperty(candidate.user, 'id')) {
      return null;
    }
    return parsed as Session;
  } catch {
    return null;
  }
}

/** `true` khi URL vừa được Google/Supabase trả về kèm `?code=` (đăng nhập PKCE). */
export function hasAuthCodeInUrl(search: string): boolean {
  return new URLSearchParams(search).has('code');
}

/**
 * Trạng thái đầu của app: có phiên đã lưu thì coi là đã đăng nhập ngay, chưa
 * có thì chờ `getSession()`.
 */
export function initialAuthState(stored: Session | null): AuthState {
  return stored ? { session: stored, status: 'signed_in' } : { session: null, status: 'loading' };
}

/**
 * Trạng thái mới sau khi `supabase.auth.getSession()` trả kết quả.
 *
 * - Có phiên → đã đăng nhập.
 * - Lỗi mạng có thể thử lại (`AuthRetryableFetchError`) khi đang đăng nhập →
 *   giữ nguyên (mất mạng hoặc máy chủ tắt, không đẩy ra trang Đăng nhập).
 * - Còn lại → đã đăng xuất.
 */
export function applySessionResult(
  current: AuthState,
  session: Session | null,
  error: unknown,
): AuthState {
  if (session) {
    return { session, status: 'signed_in' };
  }
  if (isAuthRetryableFetchError(error) && current.status === 'signed_in') {
    return current;
  }
  return { session: null, status: 'signed_out' };
}

/**
 * Trạng thái mới sau một sự kiện của `onAuthStateChange`.
 *
 * - Có phiên → đã đăng nhập.
 * - `SIGNED_OUT` → đã đăng xuất.
 * - Còn lại (ví dụ `INITIAL_SESSION` với `null` khi đang thử làm mới token) → giữ nguyên.
 */
export function applyAuthEvent(
  current: AuthState,
  event: AuthChangeEvent,
  session: Session | null,
): AuthState {
  if (session) {
    return { session, status: 'signed_in' };
  }
  if (event === 'SIGNED_OUT') {
    return { session: null, status: 'signed_out' };
  }
  return current;
}
