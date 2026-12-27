import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EmptyArea } from './EmptyArea';
import type { NextLayer, ResolvedScope } from './placeScope';

const page = vi.hoisted(() => ({
  scope: { kind: 'province', code: '68', name: 'Lâm Đồng', origin: null } as ResolvedScope,
  openPicker: vi.fn(),
}));
vi.mock('./usePlaceScope', () => ({ usePlaceScope: () => page }));

const FARTHER: NextLayer = { layer: 2, nearestMeters: 14_000, isMatch: true };

/** Các nút đang hiện trong câu báo. */
function buttonLabels(container: HTMLElement): (string | null)[] {
  return [...container.querySelectorAll('ion-button')].map((button) => button.textContent);
}

describe('EmptyArea', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('L14. không lọc, còn quán ở xa: không có nút', () => {
    const { container } = render(<EmptyArea nextLayer={FARTHER} onClearFilter={null} />);
    expect(screen.getByText('Chưa có quán nào ở Lâm Đồng')).toBeTruthy();
    expect(screen.getByText('Thử tìm xa hơn, hoặc đổi nơi xem.')).toBeTruthy();
    expect(buttonLabels(container)).toEqual([]);
  });

  it('L14. không lọc, không còn quán ở xa: nút "Đổi nơi xem"', () => {
    const { container } = render(<EmptyArea nextLayer={null} onClearFilter={null} />);
    expect(screen.getByText('Thử đổi nơi xem.')).toBeTruthy();
    expect(buttonLabels(container)).toEqual(['Đổi nơi xem']);
    fireEvent.click(screen.getByText('Đổi nơi xem'));
    expect(page.openPicker).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['còn quán ở xa', FARTHER, 'Thử bỏ lọc, tìm xa hơn, hoặc đổi nơi xem.'],
    ['không còn quán ở xa', null, 'Thử bỏ lọc, hoặc đổi nơi xem.'],
  ])('L14. đang lọc, %s: nút "Bỏ lọc"', (_case, nextLayer, message) => {
    const clearFilter = vi.fn();
    const { container } = render(<EmptyArea nextLayer={nextLayer} onClearFilter={clearFilter} />);
    expect(screen.getByText(message)).toBeTruthy();
    expect(buttonLabels(container)).toEqual(['Bỏ lọc']);
    fireEvent.click(screen.getByText('Bỏ lọc'));
    expect(clearFilter).toHaveBeenCalledTimes(1);
    expect(page.openPicker).not.toHaveBeenCalled();
  });
});
