/** `localStorage` của trang, hoặc `null` khi trình duyệt chặn truy cập. */
export function getLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
