import type { AppUser } from './types';

/** Việc admin làm được với một tài khoản ở trang "Người dùng". */
export type UserAction = 'change_role' | 'block' | 'unblock';

/**
 * Các việc làm được với một tài khoản (P6 PLAN-SELFHOST-2D.md), khớp quyền của `set_user_role` và
 * `set_user_blocked`: chủ thì không có việc nào; đang bị chặn thì chỉ bỏ chặn; chỉ chặn được vai
 * trò "Người dùng".
 */
export function getUserActions(
  user: Pick<AppUser, 'role' | 'isOwner' | 'isBlocked'>,
): UserAction[] {
  if (user.isOwner) {
    return [];
  }
  if (user.isBlocked) {
    return ['unblock'];
  }
  return user.role === 'user' ? ['change_role', 'block'] : ['change_role'];
}
