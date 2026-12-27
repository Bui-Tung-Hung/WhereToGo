import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env';
import { createFetchWithReadDeadline, pageFetch } from './fetchWithReadDeadline';

/**
 * Khoá localStorage nơi supabase-js lưu phiên đăng nhập. Đặt cố định (thay vì
 * mặc định suy ra từ tên máy Supabase) để `authBootstrap` đọc được phiên đã lưu
 * ngay khi mở app (P14 PLAN-SELFHOST-1.md).
 */
export const AUTH_STORAGE_KEY = 'wtg-auth';

/** Việc đọc dữ liệu chờ máy chủ trả lời tối đa chừng này (P35 PLAN-Y11.md). */
const READ_DEADLINE_MS = 10_000;

/**
 * Client Supabase dùng chung cho toàn bộ app (Auth + PostgREST + Storage).
 * `flowType: 'pkce'` để dùng được trên PWA standalone (không có state cookie). Việc đọc dữ liệu có hạn
 * chờ (`createFetchWithReadDeadline`).
 */
export const supabase = createClient(env.supabaseUrl, env.supabasePublishableKey, {
  auth: {
    flowType: 'pkce',
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
    storageKey: AUTH_STORAGE_KEY,
  },
  global: {
    fetch: createFetchWithReadDeadline(pageFetch, `${env.supabaseUrl}/rest/v1/`, READ_DEADLINE_MS),
  },
});
