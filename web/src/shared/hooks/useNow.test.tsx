import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNow } from './useNow';

const NOON = new Date(2026, 11, 28, 12, 0);
const MINUTE_MS = 60_000;

/** Số phút đã qua kể từ 12:00, theo giờ mà hook trả về. */
function minutesSinceNoon(now: Date): number {
  return (now.getTime() - NOON.getTime()) / MINUTE_MS;
}

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOON });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('L11. tắt thì không chạy đồng hồ', () => {
    const { result } = renderHook(() => useNow(false));
    act(() => vi.advanceTimersByTime(5 * MINUTE_MS));
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(minutesSinceNoon(result.current.now)).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('L11. bật thì đổi sau một phút, tắt đi thì dừng', () => {
    const { result, rerender } = renderHook(({ isRunning }) => useNow(isRunning), {
      initialProps: { isRunning: true },
    });
    act(() => vi.advanceTimersByTime(MINUTE_MS - 1));
    expect(minutesSinceNoon(result.current.now)).toBe(0);
    act(() => vi.advanceTimersByTime(1));
    expect(minutesSinceNoon(result.current.now)).toBe(1);

    rerender({ isRunning: false });
    act(() => vi.advanceTimersByTime(5 * MINUTE_MS));
    expect(minutesSinceNoon(result.current.now)).toBe(1);
  });

  it('L11. mở lại app thì đổi ngay, không chờ hết phút', () => {
    const { result } = renderHook(() => useNow(true));
    // Máy ngủ: giờ trôi mà đồng hồ của trang đứng yên.
    vi.setSystemTime(NOON.getTime() + 90 * MINUTE_MS);
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(minutesSinceNoon(result.current.now)).toBe(90);
  });

  it('L11. lấy lại giờ ngay lúc vừa bật', () => {
    const { result } = renderHook(() => useNow(false));
    act(() => vi.advanceTimersByTime(7 * MINUTE_MS));
    act(() => result.current.refresh());
    expect(minutesSinceNoon(result.current.now)).toBe(7);
  });
});
