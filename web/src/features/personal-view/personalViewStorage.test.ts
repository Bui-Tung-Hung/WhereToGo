import { describe, expect, it } from 'vitest';
import { readPersonalView, savePersonalView } from './personalViewStorage';

const throwingStorage = {
  getItem(): string | null {
    throw new Error('SecurityError');
  },
  setItem(): void {
    throw new Error('QuotaExceededError');
  },
  removeItem(): void {
    throw new Error('SecurityError');
  },
};

/** Bộ nhớ giả của máy. */
function createStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

describe('personalViewStorage', () => {
  it('M3. chưa có, giá trị lạ, bị chặn hoặc ném lỗi đều là xem toàn bộ', () => {
    expect(readPersonalView('a', { getItem: () => null })).toBe(false);
    expect(readPersonalView('a', { getItem: () => 'maybe' })).toBe(false);
    expect(readPersonalView('a', null)).toBe(false);
    expect(readPersonalView('a', throwingStorage)).toBe(false);
  });

  it('M3. ghi rồi đọc lại, tắt thì xoá khoá', () => {
    const storage = createStorage();
    savePersonalView('a', true, storage);
    expect(readPersonalView('a', storage)).toBe(true);

    savePersonalView('a', false, storage);
    expect(readPersonalView('a', storage)).toBe(false);
    expect(storage.values.size).toBe(0);
  });

  it('M3. hai tài khoản không lẫn nhau', () => {
    const storage = createStorage();
    savePersonalView('a', true, storage);
    expect(readPersonalView('b', storage)).toBe(false);
    savePersonalView('b', false, storage);
    expect(readPersonalView('a', storage)).toBe(true);
  });

  it('M3. không ném lỗi khi trình duyệt không cho lưu', () => {
    expect(() => savePersonalView('a', true, throwingStorage)).not.toThrow();
    expect(() => savePersonalView('a', false, throwingStorage)).not.toThrow();
    expect(() => savePersonalView('a', true, null)).not.toThrow();
  });
});
