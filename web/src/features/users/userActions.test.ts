import { describe, expect, it } from 'vitest';
import { getUserActions } from './userActions';

describe('getUserActions', () => {
  it('tài khoản chủ: không có việc nào', () => {
    expect(getUserActions({ role: 'admin', isOwner: true, isBlocked: false })).toEqual([]);
  });

  it('đang bị chặn: chỉ bỏ chặn', () => {
    expect(getUserActions({ role: 'user', isOwner: false, isBlocked: true })).toEqual(['unblock']);
  });

  it('người dùng thường: đổi vai trò và chặn', () => {
    expect(getUserActions({ role: 'user', isOwner: false, isBlocked: false })).toEqual([
      'change_role',
      'block',
    ]);
  });

  it('quản lý, quản trị viên: chỉ đổi vai trò', () => {
    expect(getUserActions({ role: 'manager', isOwner: false, isBlocked: false })).toEqual([
      'change_role',
    ]);
    expect(getUserActions({ role: 'admin', isOwner: false, isBlocked: false })).toEqual([
      'change_role',
    ]);
  });
});
