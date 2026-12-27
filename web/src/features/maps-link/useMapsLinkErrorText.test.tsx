import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthRequiredError, InvalidMapsLinkError } from '../../lib/errors';
import type { ConnectionStatus } from '../connection/checkConnection';
import { ConnectionContext } from '../connection/connectionContext';
import { useMapsLinkErrorText } from './useMapsLinkErrorText';

const EXPIRED_TEXT = 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';

/** Hàm đổi lỗi thành câu báo, khi lần kiểm máy chủ ra `checked`. */
function setUp(checked: ConnectionStatus) {
  const recheck = vi.fn(() => Promise.resolve(checked));
  const { result } = renderHook(() => useMapsLinkErrorText(), {
    wrapper: ({ children }) => (
      <ConnectionContext.Provider value={{ status: 'online', recheck }}>
        {children}
      </ConnectionContext.Provider>
    ),
  });
  return { errorText: result.current, recheck };
}

describe('useMapsLinkErrorText', () => {
  it('E4. link sai: câu cũ, không kiểm máy chủ', async () => {
    const { errorText, recheck } = setUp('server_down');
    await expect(errorText(new InvalidMapsLinkError())).resolves.toBe(
      'Link Google Maps không hợp lệ.',
    );
    expect(recheck).not.toHaveBeenCalled();
  });

  it('E4. lỗi 401 khi máy chủ nghỉ: nói máy chủ nghỉ', async () => {
    const { errorText } = setUp('server_down');
    await expect(errorText(new AuthRequiredError())).resolves.toBe(
      'Máy chủ đang nghỉ, chưa đọc được link này.',
    );
  });

  it('E4. lỗi 401 khi máy chủ tốt: câu cũ', async () => {
    const { errorText, recheck } = setUp('online');
    await expect(errorText(new AuthRequiredError())).resolves.toBe(EXPIRED_TEXT);
    expect(recheck).toHaveBeenCalledTimes(1);
  });
});
