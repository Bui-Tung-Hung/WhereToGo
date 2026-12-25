import type { KeyboardEvent } from 'react';

/**
 * Xử lý phím Tìm (Enter) của một ô tìm: cất bàn phím để thấy kết quả, rồi chạy `onSubmit`.
 *
 * @returns Hàm gắn vào `onKeyDown` của ô tìm.
 */
export function submitOnEnter(onSubmit: () => void): (event: KeyboardEvent<HTMLElement>) => void {
  return (event) => {
    if (event.key !== 'Enter') {
      return;
    }
    if (event.target instanceof HTMLElement) {
      event.target.blur();
    }
    onSubmit();
  };
}
