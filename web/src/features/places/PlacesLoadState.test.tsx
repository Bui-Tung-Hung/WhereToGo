import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../lib/errors';
import type { ConnectionStatus } from '../connection/checkConnection';
import { ConnectionContext } from '../connection/connectionContext';

const refetch = vi.fn();
let placesQuery: { isPending: boolean; error: unknown; refetch: () => void };
vi.mock('./placeQueries', () => ({ usePlaces: () => placesQuery }));

import { PlacesLoadState } from './PlacesLoadState';

const recheck = vi.fn<() => Promise<ConnectionStatus>>();

function renderState(status: ConnectionStatus) {
  return render(
    <ConnectionContext.Provider value={{ status, recheck }}>
      <PlacesLoadState />
    </ConnectionContext.Provider>,
  );
}

describe('PlacesLoadState', () => {
  beforeEach(() => {
    placesQuery = { isPending: true, error: null, refetch };
    recheck.mockResolvedValue('server_down');
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('N2. mất mạng: báo ngay, không có nút thử lại', () => {
    renderState('offline');
    expect(screen.getByText('Đang offline')).toBeInTheDocument();
    expect(screen.getByText('Chưa có dữ liệu đã lưu trên máy này.')).toBeInTheDocument();
    expect(screen.queryByText('Thử lại')).toBeNull();
  });

  it('N2. máy chủ nghỉ: báo ngay dù chưa tải xong, "Thử lại" kiểm lại máy chủ', () => {
    renderState('server_down');
    expect(screen.getByText('Máy chủ đang nghỉ')).toBeInTheDocument();
    expect(
      screen.getByText('Máy này chưa lưu danh sách quán nào. App tự thử lại khi máy chủ chạy.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText('Thử lại'));
    expect(recheck).toHaveBeenCalledTimes(1);
    expect(refetch).not.toHaveBeenCalled();
  });

  it('N2. bình thường mà đang tải', () => {
    renderState('online');
    expect(screen.getByLabelText('Đang tải')).toBeInTheDocument();
  });

  it('N2. bình thường mà tải lỗi: "Thử lại" tải lại danh sách', () => {
    placesQuery = { isPending: false, error: new ApiError(400, '42501'), refetch };
    renderState('online');
    expect(screen.getByText('Không tải được dữ liệu')).toBeInTheDocument();
    expect(screen.getByText('Bạn không có quyền làm việc này.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Thử lại'));
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(recheck).not.toHaveBeenCalled();
  });
});
