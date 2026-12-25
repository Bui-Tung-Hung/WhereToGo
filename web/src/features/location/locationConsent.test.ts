import { describe, expect, it } from 'vitest';
import { readLocationConsent, saveLocationConsent } from './locationConsent';

const throwingStorage = {
  getItem(): string | null {
    throw new Error('SecurityError');
  },
  setItem(): void {
    throw new Error('QuotaExceededError');
  },
};

describe('readLocationConsent', () => {
  it('C1: chưa có, giá trị lạ, bị chặn hoặc ném lỗi đều là chưa trả lời', () => {
    expect(readLocationConsent({ getItem: () => null })).toBeNull();
    expect(readLocationConsent({ getItem: () => 'maybe' })).toBeNull();
    expect(readLocationConsent(null)).toBeNull();
    expect(readLocationConsent(throwingStorage)).toBeNull();
  });

  it('đọc lại đúng câu đã lưu', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
    };
    saveLocationConsent('declined', storage);
    expect(readLocationConsent(storage)).toBe('declined');
  });
});

describe('saveLocationConsent', () => {
  it('không ném lỗi khi trình duyệt không cho lưu', () => {
    expect(() => saveLocationConsent('accepted', throwingStorage)).not.toThrow();
  });
});
