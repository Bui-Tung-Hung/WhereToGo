/** Câu trả lời của người dùng ở màn giải thích vị trí (P11 PLAN-Y2.md). */
export type LocationConsent = 'accepted' | 'declined';

const STORAGE_KEY = 'wtg-location-consent';

/** `localStorage` của trang, hoặc `null` khi trình duyệt chặn truy cập. */
function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Câu trả lời đã lưu trên máy này.
 *
 * @returns `null` khi chưa trả lời, giá trị lạ, hoặc trình duyệt chặn `localStorage`.
 */
export function readLocationConsent(
  storage: Pick<Storage, 'getItem'> | null = getStorage(),
): LocationConsent | null {
  try {
    const value = storage?.getItem(STORAGE_KEY);
    return value === 'accepted' || value === 'declined' ? value : null;
  } catch {
    return null;
  }
}

/** Lưu câu trả lời. Không lưu được (bị chặn, hết chỗ) thì lần mở app sau màn giải thích hiện lại. */
export function saveLocationConsent(
  consent: LocationConsent,
  storage: Pick<Storage, 'setItem'> | null = getStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEY, consent);
  } catch {
    // Chỉ mất phần "đừng hỏi lại", app vẫn chạy bình thường trong phiên này.
  }
}
