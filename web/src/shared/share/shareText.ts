/**
 * `shared`: đã đưa cho app khác; `copied`: đã chép; `cancelled`: người dùng tự đóng bảng chia sẻ, hoặc bấm
 * lần nữa trong lúc bảng đang mở.
 */
export type ShareOutcome = 'shared' | 'copied' | 'cancelled';

/**
 * Bảng chia sẻ đang mở thì lần gọi trong chừng này được coi là bấm hai lần (P53 PLAN-Y11.md). Không bỏ qua
 * mãi, vì có bản iOS không báo lại là bảng đã đóng.
 */
const DOUBLE_TAP_MS = 3_000;

/** Lúc mở bảng chia sẻ chưa đóng; `null` khi không có bảng nào đang mở. */
let sheetOpenedAt: number | null = null;

/**
 * Gửi một đoạn chữ bằng bảng chia sẻ của máy; máy không có bảng này hoặc bảng lỗi thì chép vào bộ nhớ
 * tạm. Phải gọi ngay trong cú chạm của người dùng, nếu không trình duyệt từ chối.
 *
 * Chỉ dùng trường `text`: gửi kèm trường `url` thì vài app chỉ giữ link và bỏ chữ. Bấm hai lần nhanh thì lần
 * sau bị bỏ qua: trình duyệt từ chối mở bảng thứ hai, mà chép lúc đó là đè lên thứ người dùng đang giữ.
 *
 * @throws Lỗi của trình duyệt khi cả chia sẻ lẫn chép đều không được.
 */
export async function shareText(text: string): Promise<ShareOutcome> {
  if (sheetOpenedAt !== null && Date.now() - sheetOpenedAt < DOUBLE_TAP_MS) {
    return 'cancelled';
  }
  if (typeof navigator.share === 'function') {
    sheetOpenedAt = Date.now();
    try {
      await navigator.share({ text });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
    } finally {
      sheetOpenedAt = null;
    }
  }
  await navigator.clipboard.writeText(text);
  return 'copied';
}
