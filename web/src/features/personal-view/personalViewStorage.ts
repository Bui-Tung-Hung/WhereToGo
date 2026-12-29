import { getLocalStorage } from '../../shared/storage/localStore';

const PERSONAL_VALUE = 'on';

/** Lưu riêng cho từng tài khoản trên máy này (P7 PLAN-Y7.md). */
function storageKey(userId: string): string {
  return `wtg-personal-view:${userId}`;
}

/**
 * Lần trước tài khoản này có đang chỉ xem quán cá nhân không.
 *
 * @returns `false` khi chưa chọn, giá trị lạ, hoặc trình duyệt chặn `localStorage`.
 */
export function readPersonalView(
  userId: string,
  storage: Pick<Storage, 'getItem'> | null = getLocalStorage(),
): boolean {
  try {
    return storage?.getItem(storageKey(userId)) === PERSONAL_VALUE;
  } catch {
    return false;
  }
}

/** Nhớ lựa chọn cho lần mở app sau. Không lưu được (bị chặn, hết chỗ) thì lần sau lại xem toàn bộ. */
export function savePersonalView(
  userId: string,
  isPersonal: boolean,
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null = getLocalStorage(),
): void {
  try {
    if (isPersonal) {
      storage?.setItem(storageKey(userId), PERSONAL_VALUE);
    } else {
      storage?.removeItem(storageKey(userId));
    }
  } catch {
    // Chỉ mất phần nhớ lựa chọn, nút vẫn bật tắt được trong phiên này.
  }
}
