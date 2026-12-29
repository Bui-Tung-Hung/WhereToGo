import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, ServerUnreachableError } from '../../lib/errors';
import type { ConnectionStatus } from '../connection/checkConnection';
import { ConnectionContext } from '../connection/connectionContext';
import { SinglePlaceLoadState } from './SinglePlaceLoadState';

const recheck = vi.fn<() => Promise<ConnectionStatus>>().mockResolvedValue('server_down');
const onRetry = vi.fn();

function renderState(status: ConnectionStatus, error: unknown) {
  render(
    <ConnectionContext.Provider value={{ status, recheck }}>
      <SinglePlaceLoadState error={error} onRetry={onRetry} />
    </ConnectionContext.Provider>,
  );
}

describe('SinglePlaceLoadState', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const unsavedErrors = [
    ['đang tải', null],
    ['không gọi được máy chủ', new ServerUnreachableError()],
  ] as const;

  it.each(unsavedErrors)('N3. mất mạng, %s: chưa lưu, không có nút', (_case, error) => {
    renderState('offline', error);
    expect(screen.getByText('Quán này chưa lưu trên máy này')).toBeInTheDocument();
    expect(screen.getByText('Có mạng lại thì app tự tải.')).toBeInTheDocument();
    expect(screen.queryByText('Thử lại')).toBeNull();
  });

  it.each(unsavedErrors)('N3. máy chủ nghỉ, %s: "Thử lại" kiểm lại máy chủ', (_case, error) => {
    renderState('server_down', error);
    expect(screen.getByText('Quán này chưa lưu trên máy này')).toBeInTheDocument();
    expect(screen.getByText('Máy chủ chạy lại thì app tự tải.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Thử lại'));
    expect(recheck).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('N3. bình thường mà đang tải', () => {
    renderState('online', null);
    expect(screen.getByText('Đang tải…')).toBeInTheDocument();
    expect(screen.queryByText('Thử lại')).toBeNull();
  });

  it('N3. bình thường mà tải lỗi: "Thử lại" tải lại quán', () => {
    renderState('online', new ServerUnreachableError());
    expect(screen.getByText('Không tải được địa điểm')).toBeInTheDocument();
    expect(screen.getByText(/^Không kết nối được máy chủ/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Thử lại'));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(recheck).not.toHaveBeenCalled();
  });

  it.each(['offline', 'server_down'] as const)(
    'N3. %s mà lỗi do việc khác: vẫn nói đúng lỗi đó',
    (status) => {
      renderState(status, new ApiError(400, '42501'));
      expect(screen.getByText('Không tải được địa điểm')).toBeInTheDocument();
      expect(screen.getByText('Bạn không có quyền làm việc này.')).toBeInTheDocument();
    },
  );
});
