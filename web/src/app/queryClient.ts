import { QueryClient, type Query } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';
import { del, get, set } from 'idb-keyval';
import { ApiError, AuthRequiredError, ServerUnreachableError } from '../lib/errors';

/** Thời gian giữ cache trong bộ nhớ trước khi bị dọn (7 ngày, mục 6.7 PLAN.md). */
const GC_TIME_MS = 7 * 24 * 60 * 60 * 1000;

/** Thời gian dữ liệu còn được coi là "mới" (mục 6.7 PLAN.md). */
const STALE_TIME_MS = 30_000;

/** Số lần thử lại tối đa khi request lỗi (mục 6.7 PLAN.md). */
const MAX_RETRY_COUNT = 2;

/** Khoá lưu cache của TanStack Query trong IndexedDB (mục 6.7 PLAN.md). */
const PERSIST_CACHE_KEY = 'wtg-query-cache';

/** Bản lưu trên máy cũ hơn chừng này thì bỏ (7 ngày, mục 6.7 PLAN.md). */
const PERSIST_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Dấu của dữ liệu lưu trên máy (P47 PLAN-Y11.md): khác dấu thì app bỏ hết bản đã lưu, vì dữ liệu cũ thiếu
 * trường có thể làm trang hỏng khi vẽ. KHÔNG phải phiên bản app: app tự cập nhật cả khi máy chủ nghỉ, bỏ
 * bản lưu lúc đó là không còn quán nào để xem.
 *
 * Phải đổi thành số phiên bản web đang làm khi một trường của dữ liệu được lưu (kết quả của mọi `useQuery`)
 * được thêm, bớt, đổi tên hoặc đổi kiểu. `savedDataVersion.test.ts` nhắc ba trường hợp đầu; đổi kiểu mà giữ
 * tên trường thì phải tự nhớ.
 */
export const SAVED_DATA_VERSION = '0.16.0';

/**
 * `false` khi lỗi không đáng thử lại: hết phiên đăng nhập, lỗi 4xx từ API
 * (dữ liệu/yêu cầu sai, thử lại vô ích), hoặc không gọi được máy chủ
 * (`ConnectionProvider` tự kiểm rồi tải lại, cả khi máy chủ vẫn chạy — P36,
 * P50 PLAN-Y11.md).
 */
function isRetryableError(error: unknown): boolean {
  if (error instanceof AuthRequiredError || error instanceof ServerUnreachableError) {
    return false;
  }
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return true;
}

/** Hàm `retry` dùng chung cho query: tối đa {@link MAX_RETRY_COUNT} lần, bỏ qua lỗi không đáng thử lại. */
function retry(failureCount: number, error: unknown): boolean {
  return isRetryableError(error) && failureCount < MAX_RETRY_COUNT;
}

/**
 * Có ghi truy vấn này xuống máy không (P34 PLAN-Y11.md): còn dữ liệu là giữ, kể cả khi lần tải lại gần nhất
 * bị lỗi. Mặc định của thư viện chỉ giữ truy vấn đang tốt, nên một lần tải lỗi là mất bản đã lưu.
 */
export function shouldKeepQuery(query: Query): boolean {
  return query.state.data !== undefined;
}

/**
 * Tạo `QueryClient` dùng chung cho toàn app (mục 6.7 PLAN.md):
 * - `gcTime` 7 ngày, `staleTime` 30 giây.
 * - `networkMode: 'offlineFirst'` — vẫn trả dữ liệu cache khi offline thay
 *   vì chặn request.
 * - `retry` tối đa {@link MAX_RETRY_COUNT} lần, không thử lại khi hết phiên
 *   đăng nhập (`AuthRequiredError`), lỗi 4xx, hoặc không gọi được máy chủ
 *   (`ServerUnreachableError`).
 * - `refetchOnWindowFocus: true`.
 *
 * @returns `QueryClient` mới, chưa gắn persister.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        gcTime: GC_TIME_MS,
        staleTime: STALE_TIME_MS,
        networkMode: 'offlineFirst',
        refetchOnWindowFocus: true,
        retry,
      },
    },
  });
}

/**
 * Tạo persister lưu cache của TanStack Query vào IndexedDB (qua
 * `idb-keyval`), dưới một khoá duy nhất `wtg-query-cache` (mục 6.7 PLAN.md).
 *
 * @returns Persister dùng trong {@link createPersistOptions}.
 */
function createPersister() {
  return createAsyncStoragePersister({
    key: PERSIST_CACHE_KEY,
    storage: {
      getItem: (key: string) => get<string>(key),
      setItem: (key: string, value: string) => set(key, value),
      removeItem: (key: string) => del(key),
    },
  });
}

/**
 * Cách lưu dữ liệu trên máy, dùng cho `PersistQueryClientProvider`: giữ tối đa 7 ngày, chỉ bỏ khi
 * {@link SAVED_DATA_VERSION} đổi, và giữ mọi truy vấn còn dữ liệu ({@link shouldKeepQuery}).
 */
export function createPersistOptions(): Omit<PersistQueryClientOptions, 'queryClient'> {
  return {
    persister: createPersister(),
    maxAge: PERSIST_MAX_AGE_MS,
    buster: SAVED_DATA_VERSION,
    dehydrateOptions: { shouldDehydrateQuery: shouldKeepQuery },
  };
}

/**
 * `QueryClient` đang hoạt động của app (được `App.tsx` đăng ký ngay sau khi
 * tạo), để `authService.signOut()` có thể xoá cache trong bộ nhớ của nó mà
 * không tạo phụ thuộc vòng `app/` → `features/auth/` (yêu cầu bổ sung ghi
 * nhận từ Giai đoạn A — xem PLAN.md bước 68).
 */
let activeQueryClient: QueryClient | null = null;

/** Đăng ký `QueryClient` duy nhất của app. Chỉ gọi một lần, trong `App.tsx`. */
export function registerActiveQueryClient(client: QueryClient): void {
  activeQueryClient = client;
}

/**
 * Xoá cache trong bộ nhớ của `QueryClient` đang hoạt động (không làm gì nếu
 * chưa có client nào được đăng ký — ví dụ trong lúc chạy unit test). Được
 * `authService.signOut()` gọi, bên cạnh việc xoá cache đã persist trong
 * IndexedDB đã có sẵn.
 */
export function clearActiveQueryClient(): void {
  activeQueryClient?.clear();
}
