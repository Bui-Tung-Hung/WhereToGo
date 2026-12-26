import { describe, expect, it } from 'vitest';
import { hasSameIds, toggleId } from './idLists';

describe('toggleId', () => {
  it('F11. chưa có thì thêm vào cuối, có rồi thì bỏ ra, không sửa mảng cũ', () => {
    const ids = ['a', 'b'];
    expect(toggleId(ids, 'c')).toEqual(['a', 'b', 'c']);
    expect(toggleId(ids, 'a')).toEqual(['b']);
    expect(ids).toEqual(['a', 'b']);
  });
});

describe('hasSameIds', () => {
  it('F11. khác thứ tự vẫn là giống, thừa hoặc thiếu một id là khác', () => {
    expect(hasSameIds(['a', 'b'], ['b', 'a'])).toBe(true);
    expect(hasSameIds([], [])).toBe(true);
    expect(hasSameIds(['a', 'b'], ['a'])).toBe(false);
    expect(hasSameIds(['a', 'b'], ['a', 'c'])).toBe(false);
  });
});
