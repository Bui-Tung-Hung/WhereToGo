/** `shared`: đã đưa cho app khác; `copied`: đã chép; `cancelled`: người dùng tự đóng bảng chia sẻ. */
export type ShareOutcome = 'shared' | 'copied' | 'cancelled';

/**
 * Gửi một đoạn chữ bằng bảng chia sẻ của máy; máy không có bảng này hoặc bảng lỗi thì chép vào bộ nhớ
 * tạm. Phải gọi ngay trong cú chạm của người dùng, nếu không trình duyệt từ chối.
 *
 * Chỉ dùng trường `text`: gửi kèm trường `url` thì vài app chỉ giữ link và bỏ chữ.
 *
 * @throws Lỗi của trình duyệt khi cả chia sẻ lẫn chép đều không được.
 */
export async function shareText(text: string): Promise<ShareOutcome> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }
  await navigator.clipboard.writeText(text);
  return 'copied';
}
