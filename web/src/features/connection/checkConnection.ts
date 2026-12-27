import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { isUnreachableStatus } from '../../lib/serverReachability';

/** Ba tình trạng của app (P28 PLAN-Y11.md): bình thường, điện thoại mất mạng, máy chủ nghỉ. */
export type ConnectionStatus = 'online' | 'offline' | 'server_down';

/** Hạn chung cho hai bước hỏi máy chủ (P29). */
const SERVER_DEADLINE_MS = 8_000;
/** Hạn tải thử một file của trang web. */
const SITE_DEADLINE_MS = 5_000;

export interface ConnectionDeps {
  fetchImpl: typeof fetch;
  supabaseUrl: string;
  publishableKey: string;
  /** Một file nhỏ của trang web app, không nằm trong bản lưu sẵn của app. */
  siteFileUrl: string;
  /** Điện thoại có báo là đang có mạng không. */
  isDeviceOnline: () => boolean;
  /** Lấy phiên đăng nhập, xin lại quyền nếu đã quá hạn. */
  loadSession: () => Promise<{ error: unknown }>;
}

/**
 * Chạy một phép thử có hạn chờ. Không gọi được và quá hạn đều có nghĩa là "không", nên lỗi mạng ở đây là
 * câu trả lời chứ không phải sự cố.
 */
async function succeedsWithin(
  deadlineMs: number,
  attempt: (signal: AbortSignal) => Promise<boolean>,
): Promise<boolean> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<false>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(false);
    }, deadlineMs);
  });
  try {
    return await Promise.race([attempt(controller.signal), expired]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Máy chủ, database và phần đăng nhập có dùng được không. Hỏi thẳng database bằng khoá công khai: bị từ
 * chối vì chưa đăng nhập cũng đủ biết là database đang chạy. Không hỏi phần đăng nhập trước, vì nó có thể
 * lên trước database.
 */
async function isServerReady(deps: ConnectionDeps, signal: AbortSignal): Promise<boolean> {
  const response = await deps.fetchImpl(
    `${deps.supabaseUrl}/rest/v1/categories?select=id&limit=1`,
    { headers: { apikey: deps.publishableKey }, signal },
  );
  if (isUnreachableStatus(response.status)) {
    return false;
  }
  const { error } = await deps.loadSession();
  return !isAuthRetryableFetchError(error);
}

/** Trang web của app có tải được không; không lấy bản lưu sẵn của trình duyệt. */
async function isSiteReachable(deps: ConnectionDeps, signal: AbortSignal): Promise<boolean> {
  const response = await deps.fetchImpl(deps.siteFileUrl, { cache: 'no-store', signal });
  return response.ok;
}

/**
 * Phân biệt điện thoại mất mạng với máy chủ nghỉ (P29 PLAN-Y11.md): máy chủ không đáp mà trang web của app
 * vẫn tải được thì là máy chủ nghỉ, cả hai đều không được thì là mất mạng. Lâu nhất 13 giây.
 */
export async function checkConnection(deps: ConnectionDeps): Promise<ConnectionStatus> {
  if (!deps.isDeviceOnline()) {
    return 'offline';
  }
  if (await succeedsWithin(SERVER_DEADLINE_MS, (signal) => isServerReady(deps, signal))) {
    // Điện thoại có thể vừa mất mạng trong lúc đang hỏi.
    return deps.isDeviceOnline() ? 'online' : 'offline';
  }
  const hasInternet = await succeedsWithin(SITE_DEADLINE_MS, (signal) =>
    isSiteReachable(deps, signal),
  );
  return hasInternet ? 'server_down' : 'offline';
}
