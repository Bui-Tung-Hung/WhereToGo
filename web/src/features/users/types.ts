import type { Role } from '../roles/roleRepository';

/** Một tài khoản trong trang "Người dùng" (P11 PLAN-SELFHOST-2C.md), đọc bằng hàm `list_users`. */
export interface AppUser {
  id: string;
  /** Tên theo P13 PLAN-SELFHOST-2B.md (`full_name`, `name`, email, id). */
  label: string;
  email: string | null;
  role: Role;
  /** Tài khoản chủ: không đổi được vai trò. */
  isOwner: boolean;
  createdAt: string;
  lastSignInAt: string | null;
  /** Đang bị chặn: không đăng nhập và không đóng góp được (P6 PLAN-SELFHOST-2D.md). */
  isBlocked: boolean;
}

/**
 * Tên người theo id (P13 PLAN-SELFHOST-2C.md). Là bản ghi thường, không dùng `Map`, để cache lưu
 * vào IndexedDB được.
 */
export type UserLabels = Readonly<Record<string, string>>;
