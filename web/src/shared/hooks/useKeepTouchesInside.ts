import { useEffect, type RefObject } from 'react';

/**
 * Giữ cú chạm và cú nhấn chuột bắt đầu trong một khung lại trong khung đó.
 *
 * Ionic coi cú kéo bắt đầu gần mép trái là "quay lại trang trước" và ưu tiên nó hơn mọi cú kéo khác,
 * nên thứ gì kéo được mà nằm sát mép trái thì bị giành mất (P31 PLAN-Y1-Y3.md, P7 PLAN-Y4.md). Bấm
 * trong khung vẫn chạy bình thường vì `click` không bị chặn.
 *
 * Phải dùng listener gốc: `onTouchStart` của React nghe ở gốc trang, chạy sau Ionic.
 *
 * @param containerRef - Khung cần giữ; phải có mặt từ lần vẽ đầu tiên.
 */
export function useKeepTouchesInside(containerRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }
    const keepInside = (event: Event): void => event.stopPropagation();
    container.addEventListener('touchstart', keepInside, { passive: true });
    container.addEventListener('mousedown', keepInside);
    return () => {
      container.removeEventListener('touchstart', keepInside);
      container.removeEventListener('mousedown', keepInside);
    };
  }, [containerRef]);
}
