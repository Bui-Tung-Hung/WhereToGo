import { useEffect, type RefObject } from 'react';

/**
 * Bấm Lưu mà form có lỗi thì cất bàn phím và đưa dòng lỗi trên cùng vào giữa màn hình (P14
 * PLAN-Y8.md). Chỉ chạy khi số lần bấm Lưu tăng, nên sửa ô khác sau đó không làm trang tự cuộn.
 *
 * @param containerRef - Khung chứa mọi ô của form; dòng lỗi được tìm theo dấu của `FieldError`.
 * @param submitCount - `formState.submitCount` của react-hook-form; tăng trong cùng lượt cập nhật
 *   với danh sách lỗi, nên lúc hook chạy thì dòng lỗi đã có trên trang.
 */
export function useScrollToFirstError(
  containerRef: RefObject<HTMLElement | null>,
  submitCount: number,
): void {
  useEffect(() => {
    if (submitCount === 0) {
      return;
    }
    const firstError = containerRef.current?.querySelector('[data-field-error]');
    if (!firstError) {
      return;
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [containerRef, submitCount]);
}
