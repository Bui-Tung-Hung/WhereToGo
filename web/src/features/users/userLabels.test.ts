import { describe, expect, it } from 'vitest';
import { getUserLabel, shortUserId, uniqueUserIds } from './userLabels';

describe('uniqueUserIds', () => {
  it('bỏ null, bỏ trùng và xếp thứ tự', () => {
    expect(uniqueUserIds(['c', null, 'a', 'c', 'b', null])).toEqual(['a', 'b', 'c']);
  });

  it('danh sách rỗng trả mảng rỗng', () => {
    expect(uniqueUserIds([])).toEqual([]);
  });
});

describe('shortUserId', () => {
  it('lấy 8 ký tự đầu của id', () => {
    expect(shortUserId('e39a1e63-0000-4000-8000-000000000000')).toBe('e39a1e63');
  });
});

describe('getUserLabel', () => {
  const ID = 'e39a1e63-0000-4000-8000-000000000000';

  it('id null là "Người dùng đã xoá"', () => {
    expect(getUserLabel({ [ID]: 'An' }, null)).toBe('Người dùng đã xoá');
  });

  it('có tên thì trả tên', () => {
    expect(getUserLabel({ [ID]: 'An' }, ID)).toBe('An');
  });

  it('chưa tải xong hoặc không có tên thì trả 8 ký tự đầu của id', () => {
    expect(getUserLabel(undefined, ID)).toBe('e39a1e63');
    expect(getUserLabel({}, ID)).toBe('e39a1e63');
  });
});
