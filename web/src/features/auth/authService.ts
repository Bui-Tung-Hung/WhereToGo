import { del } from 'idb-keyval';
import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import { clearActiveQueryClient } from '../../app/queryClient';
import { AuthRequiredError, ServerUnreachableError } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { supabase } from '../../lib/supabaseClient';
import { clearThumbnails } from '../photos/thumbnailCache';

/**
 * Khoá IndexedDB nơi TanStack Query lưu cache đã persist (mục 6.7 PLAN.md).
 * Khai báo lặp lại như một hằng số ở đây (thay vì import từ `app/queryClient.ts`,
 * vốn thuộc Giai đoạn C) để `signOut` có thể xoá cache đã lưu tạm ngay từ Giai đoạn A.
 */
const QUERY_CACHE_PERSIST_KEY = 'wtg-query-cache';

/**
 * Hoàn tất đăng nhập OAuth PKCE: để supabase-js đổi `?code=` trong URL lấy
 * phiên. Chỉ gọi (và `await`) khi URL có `?code=`, TRƯỚC khi render router,
 * để không điều hướng sai trong lúc đổi code (mục 6.1 PLAN.md, P15
 * PLAN-SELFHOST-1.md).
 *
 * @returns Session hiện tại (đã đăng nhập) hoặc `null`.
 */
export async function initializeAuth(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/**
 * Bắt đầu luồng đăng nhập Google (PKCE), luôn hiện bảng chọn tài khoản
 * Google (P13 PLAN-SELFHOST-1.md).
 */
export async function signInWithGoogle(): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin + import.meta.env.BASE_URL,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) {
    throw error;
  }
}

/**
 * Đăng xuất và dọn mọi dữ liệu đã lưu tạm của phiên trước (ảnh thu nhỏ,
 * cache TanStack Query trong bộ nhớ lẫn bản đã persist trong IndexedDB —
 * carry-over ghi nhận từ Giai đoạn A, xem PLAN.md bước 68).
 */
export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
  await clearThumbnails();
  clearActiveQueryClient();
  try {
    await del(QUERY_CACHE_PERSIST_KEY);
  } catch (error) {
    logger.warn('query_cache_persist_clear_failed', {
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * Phiên đăng nhập hiện tại, xin lại quyền nếu đã quá hạn. Phiên quá hạn mà máy chủ nghỉ thì KHÔNG phải là
 * hết phiên (P39 PLAN-Y11.md).
 */
async function requireSession(): Promise<Session> {
  const { data, error } = await supabase.auth.getSession();
  if (data.session) {
    return data.session;
  }
  throw isAuthRetryableFetchError(error)
    ? new ServerUnreachableError(error)
    : new AuthRequiredError();
}

/**
 * Access token Supabase hiện tại, dùng để gọi server API.
 *
 * @throws {AuthRequiredError} Khi chưa đăng nhập.
 * @throws {ServerUnreachableError} Khi phiên đã quá hạn mà không gọi được máy chủ để xin lại.
 */
export async function getSupabaseAccessToken(): Promise<string> {
  return (await requireSession()).access_token;
}

/**
 * Id của user đang đăng nhập, dùng để dựng đường dẫn ảnh trong Storage
 * (`<user_id>/<place_id>/<photo_id>.jpg`).
 *
 * @throws {AuthRequiredError} Khi chưa đăng nhập.
 * @throws {ServerUnreachableError} Khi phiên đã quá hạn mà không gọi được máy chủ để xin lại.
 */
export async function getCurrentUserId(): Promise<string> {
  return (await requireSession()).user.id;
}
