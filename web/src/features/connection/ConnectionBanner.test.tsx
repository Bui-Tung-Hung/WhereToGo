import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ConnectionStatus } from './checkConnection';
import { ConnectionBanner } from './ConnectionBanner';
import { ConnectionContext } from './connectionContext';

function renderBanner(status: ConnectionStatus) {
  return render(
    <ConnectionContext.Provider value={{ status, recheck: () => Promise.resolve(status) }}>
      <ConnectionBanner />
    </ConnectionContext.Provider>,
  );
}

describe('ConnectionBanner', () => {
  afterEach(cleanup);

  it('C4. bình thường thì không vẽ gì', () => {
    expect(renderBanner('online').container.innerHTML).toBe('');
  });

  it.each([
    ['offline', 'Đang offline — chỉ xem được'],
    ['server_down', 'Máy chủ đang nghỉ. Chỉ xem được quán đã lưu trên máy này.'],
  ] as const)('C4. %s: đúng câu', (status, text) => {
    renderBanner(status);
    expect(screen.getByRole('status').textContent).toBe(text);
  });
});
