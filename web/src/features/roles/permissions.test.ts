import { describe, expect, it } from 'vitest';
import type { PlaceReviewStatus } from '../places/types';
import { canEditPlace, canManageTaxonomy, hasRole } from './permissions';
import type { Role } from './roleRepository';

describe('hasRole', () => {
  const cases: [Role, Role, boolean][] = [
    ['user', 'user', true],
    ['user', 'manager', false],
    ['user', 'admin', false],
    ['manager', 'user', true],
    ['manager', 'manager', true],
    ['manager', 'admin', false],
    ['admin', 'user', true],
    ['admin', 'manager', true],
    ['admin', 'admin', true],
  ];

  it.each(cases)('vai trò %s so với %s → %s', (role, required, expected) => {
    expect(hasRole(role, required)).toBe(expected);
  });
});

describe('canEditPlace', () => {
  function makePlace(
    userId: string,
    reviewStatus: PlaceReviewStatus,
    deletedAt: string | null = null,
  ) {
    return { userId, reviewStatus, deletedAt };
  }

  it('manager sửa được quán đã duyệt của người khác', () => {
    expect(canEditPlace(makePlace('other', 'approved'), 'manager', 'me')).toBe(true);
  });

  it('admin sửa được quán chờ duyệt của người khác', () => {
    expect(canEditPlace(makePlace('other', 'pending'), 'admin', 'me')).toBe(true);
  });

  it('user sửa được quán mình tạo đang chờ duyệt', () => {
    expect(canEditPlace(makePlace('me', 'pending'), 'user', 'me')).toBe(true);
  });

  it('user sửa được quán mình tạo bị từ chối', () => {
    expect(canEditPlace(makePlace('me', 'rejected'), 'user', 'me')).toBe(true);
  });

  it('user không sửa được quán mình tạo đã được duyệt', () => {
    expect(canEditPlace(makePlace('me', 'approved'), 'user', 'me')).toBe(false);
  });

  it('user không sửa được quán chờ duyệt của người khác', () => {
    expect(canEditPlace(makePlace('other', 'pending'), 'user', 'me')).toBe(false);
  });

  it('chưa biết người đang đăng nhập thì user không sửa được', () => {
    expect(canEditPlace(makePlace('me', 'pending'), 'user', null)).toBe(false);
  });

  it('quán đã xoá thì manager cũng không sửa được', () => {
    expect(
      canEditPlace(makePlace('other', 'approved', '2026-12-15T00:00:00.000Z'), 'manager', 'me'),
    ).toBe(false);
  });
});

describe('canManageTaxonomy', () => {
  it('chỉ admin quản lý được nhóm và nhãn', () => {
    expect(canManageTaxonomy('user')).toBe(false);
    expect(canManageTaxonomy('manager')).toBe(false);
    expect(canManageTaxonomy('admin')).toBe(true);
  });
});
