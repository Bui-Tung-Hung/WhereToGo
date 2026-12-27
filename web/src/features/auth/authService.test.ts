import { AuthRetryableFetchError, AuthSessionMissingError } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { AuthRequiredError, ServerUnreachableError } from '../../lib/errors';

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock('../../lib/supabaseClient', () => ({ supabase: { auth: { getSession } } }));

import { getCurrentUserId, getSupabaseAccessToken } from './authService';

const READERS = [
  ['getCurrentUserId', getCurrentUserId],
  ['getSupabaseAccessToken', getSupabaseAccessToken],
] as const;

describe.each(READERS)('%s', (_name, read) => {
  it('E3. xin lại phiên mà không gọi được máy chủ thì không báo hết phiên', async () => {
    getSession.mockResolvedValue({
      data: { session: null },
      error: new AuthRetryableFetchError('Failed to fetch', 0),
    });
    await expect(read()).rejects.toBeInstanceOf(ServerUnreachableError);
  });

  it('E3. không có phiên, hoặc phiên hỏng, thì phải đăng nhập lại', async () => {
    getSession.mockResolvedValue({ data: { session: null }, error: null });
    await expect(read()).rejects.toBeInstanceOf(AuthRequiredError);
    getSession.mockResolvedValue({
      data: { session: null },
      error: new AuthSessionMissingError(),
    });
    await expect(read()).rejects.toBeInstanceOf(AuthRequiredError);
  });
});

describe('phiên còn dùng được', () => {
  it('E3. trả id người dùng và access token', async () => {
    const session = { access_token: 'token-1', user: { id: 'user-1' } };
    getSession.mockResolvedValue({ data: { session }, error: null });
    await expect(getCurrentUserId()).resolves.toBe('user-1');
    await expect(getSupabaseAccessToken()).resolves.toBe('token-1');
  });
});
