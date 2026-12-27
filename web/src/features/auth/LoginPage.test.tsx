import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConnectionStatus } from '../connection/checkConnection';
import { ConnectionContext } from '../connection/connectionContext';

const { signInWithGoogle } = vi.hoisted(() => ({ signInWithGoogle: vi.fn() }));
vi.mock('./authService', () => ({ signInWithGoogle }));

import { LoginPage } from './LoginPage';

const recheck = vi.fn<() => Promise<ConnectionStatus>>();

function renderPage() {
  render(
    <ConnectionContext.Provider value={{ status: 'online', recheck }}>
      <LoginPage />
    </ConnectionContext.Provider>,
  );
}

async function tapSignIn(): Promise<void> {
  await act(async () => {
    fireEvent.click(screen.getByText('Tiếp tục với Google'));
  });
}

describe('LoginPage', () => {
  beforeEach(() => signInWithGoogle.mockResolvedValue(undefined));
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it.each([
    ['server_down', 'Máy chủ đang nghỉ, hãy thử lại sau.'],
    ['offline', 'Máy bạn đang mất mạng, hãy thử lại sau.'],
  ] as const)('E5. %s: báo ở đây, không sang Google, bấm lại được', async (status, text) => {
    recheck.mockResolvedValue(status);
    renderPage();
    await tapSignIn();
    expect(screen.getByRole('alert').textContent).toBe(text);
    expect(signInWithGoogle).not.toHaveBeenCalled();

    recheck.mockResolvedValue('online');
    await tapSignIn();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(signInWithGoogle).toHaveBeenCalledTimes(1);
  });

  it('E5. bình thường: sang Google đúng một lần', async () => {
    recheck.mockResolvedValue('online');
    renderPage();
    await tapSignIn();
    expect(recheck).toHaveBeenCalledTimes(1);
    expect(signInWithGoogle).toHaveBeenCalledTimes(1);
  });
});
