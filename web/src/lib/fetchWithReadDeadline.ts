/**
 * `fetch` của trang, tra lại mỗi lần gọi. Không giữ sẵn tham chiếu để ai thay `window.fetch` sau đó (chặn
 * lệnh ghi khi kiểm trong trình duyệt) thì vẫn có tác dụng.
 */
export const pageFetch: typeof fetch = (...args) => fetch(...args);

/** Lời gọi chỉ đọc dữ liệu từ `restUrl`, và chưa có cách huỷ riêng. */
function isPlainRead(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  restUrl: string,
): boolean {
  if (input instanceof Request || init?.signal) {
    return false;
  }
  const method = (init?.method ?? 'GET').toUpperCase();
  return (method === 'GET' || method === 'HEAD') && String(input).startsWith(restUrl);
}

/**
 * Bọc `fetch` để việc đọc dữ liệu có hạn chờ (P35 PLAN-Y11.md): quá `deadlineMs` mà máy chủ chưa trả lời
 * thì huỷ, lỗi mang tên `AbortError` nên supabase-js không thử lại. Máy chủ đã bắt đầu trả lời thì không
 * cắt nữa. Các lời gọi khác (lưu, ảnh, đăng nhập, xin lại phiên) đi thẳng, không có hạn.
 *
 * @param fetchImpl - Hàm gọi mạng thật, thường là `pageFetch`.
 * @param restUrl - Đầu địa chỉ của phần đọc dữ liệu, ví dụ `https://<máy chủ>/rest/v1/`.
 * @param deadlineMs - Hạn chờ câu trả lời.
 */
export function createFetchWithReadDeadline(
  fetchImpl: typeof fetch,
  restUrl: string,
  deadlineMs: number,
): typeof fetch {
  return async (input, init) => {
    if (!isPlainRead(input, init, restUrl)) {
      return fetchImpl(input, init);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), deadlineMs);
    try {
      return await fetchImpl(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };
}
