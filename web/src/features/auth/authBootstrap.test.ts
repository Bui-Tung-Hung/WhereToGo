import { AuthRetryableFetchError, type Session } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import {
  applyAuthEvent,
  applySessionResult,
  hasAuthCodeInUrl,
  initialAuthState,
  readStoredSession,
  type AuthState,
} from './authBootstrap';

const KEY = 'wtg-auth';

const SESSION = {
  access_token: 'token-a',
  refresh_token: 'refresh-a',
  expires_at: 1,
  user: { id: 'user-1' },
} as unknown as Session;

const OTHER_SESSION = { ...SESSION, access_token: 'token-b' } as Session;

const SIGNED_IN: AuthState = { session: SESSION, status: 'signed_in' };
const LOADING: AuthState = { session: null, status: 'loading' };

/** Storage giả chỉ có `getItem`, trả về đúng giá trị cho khoá `KEY`. */
function storageWith(value: string | null): Pick<Storage, 'getItem'> {
  return { getItem: (key: string) => (key === KEY ? value : null) };
}

describe('readStoredSession', () => {
  it('trả về phiên khi dữ liệu hợp lệ', () => {
    expect(readStoredSession(storageWith(JSON.stringify(SESSION)), KEY)).toEqual(SESSION);
  });

  it('trả null khi JSON hỏng', () => {
    expect(readStoredSession(storageWith('{không phải json'), KEY)).toBeNull();
  });

  it('trả null khi thiếu access_token', () => {
    const withoutToken = { refresh_token: 'refresh-a', user: { id: 'user-1' } };
    expect(readStoredSession(storageWith(JSON.stringify(withoutToken)), KEY)).toBeNull();
  });

  it('trả null khi getItem ném lỗi', () => {
    const throwing: Pick<Storage, 'getItem'> = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readStoredSession(throwing, KEY)).toBeNull();
  });

  it('trả null khi không có storage', () => {
    expect(readStoredSession(undefined, KEY)).toBeNull();
  });
});

describe('hasAuthCodeInUrl', () => {
  it('nhận ra ?code=', () => {
    expect(hasAuthCodeInUrl('?code=abc')).toBe(true);
  });

  it('không nhầm URL rỗng hoặc URL lỗi', () => {
    expect(hasAuthCodeInUrl('')).toBe(false);
    expect(hasAuthCodeInUrl('?error=x')).toBe(false);
  });
});

describe('initialAuthState', () => {
  it('có phiên đã lưu thì vào trạng thái đã đăng nhập ngay', () => {
    expect(initialAuthState(SESSION)).toEqual(SIGNED_IN);
  });

  it('chưa có phiên thì chờ', () => {
    expect(initialAuthState(null)).toEqual(LOADING);
  });
});

describe('applySessionResult', () => {
  it('có phiên thì đã đăng nhập', () => {
    expect(applySessionResult(LOADING, OTHER_SESSION, null)).toEqual({
      session: OTHER_SESSION,
      status: 'signed_in',
    });
  });

  it('lỗi mạng thử lại được khi đang đăng nhập thì giữ nguyên', () => {
    const error = new AuthRetryableFetchError('x', 0);
    expect(applySessionResult(SIGNED_IN, null, error)).toBe(SIGNED_IN);
  });

  it('lỗi mạng thử lại được khi đang chờ thì đăng xuất', () => {
    const error = new AuthRetryableFetchError('x', 0);
    expect(applySessionResult(LOADING, null, error)).toEqual({
      session: null,
      status: 'signed_out',
    });
  });

  it('lỗi khác thì đăng xuất', () => {
    expect(applySessionResult(SIGNED_IN, null, new Error('invalid refresh token'))).toEqual({
      session: null,
      status: 'signed_out',
    });
  });

  it('không có phiên, không lỗi thì đăng xuất', () => {
    expect(applySessionResult(SIGNED_IN, null, null)).toEqual({
      session: null,
      status: 'signed_out',
    });
  });
});

describe('applyAuthEvent', () => {
  it('có phiên thì đã đăng nhập', () => {
    expect(applyAuthEvent(LOADING, 'SIGNED_IN', OTHER_SESSION)).toEqual({
      session: OTHER_SESSION,
      status: 'signed_in',
    });
  });

  it('SIGNED_OUT thì đăng xuất', () => {
    expect(applyAuthEvent(SIGNED_IN, 'SIGNED_OUT', null)).toEqual({
      session: null,
      status: 'signed_out',
    });
  });

  it('INITIAL_SESSION rỗng (đang thử làm mới token) thì giữ nguyên', () => {
    expect(applyAuthEvent(SIGNED_IN, 'INITIAL_SESSION', null)).toBe(SIGNED_IN);
  });

  it('TOKEN_REFRESHED rỗng thì giữ nguyên', () => {
    expect(applyAuthEvent(SIGNED_IN, 'TOKEN_REFRESHED', null)).toBe(SIGNED_IN);
  });
});
