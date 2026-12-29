import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { shareText } from './shareText';

const share = vi.fn<(data: ShareData) => Promise<void>>();
const writeText = vi.fn<(text: string) => Promise<void>>();

function setNavigator(name: 'share' | 'clipboard', value: unknown): void {
  Object.defineProperty(navigator, name, { value, configurable: true });
}

beforeEach(() => {
  share.mockReset().mockResolvedValue(undefined);
  writeText.mockReset().mockResolvedValue(undefined);
  setNavigator('share', share);
  setNavigator('clipboard', { writeText });
});

afterEach(() => {
  setNavigator('share', undefined);
  setNavigator('clipboard', undefined);
});

describe('shareText', () => {
  it('S5. gọi bảng chia sẻ đúng một lần, chỉ có chữ', async () => {
    await expect(shareText('Phở Thìn')).resolves.toBe('shared');

    expect(share.mock.calls).toEqual([[{ text: 'Phở Thìn' }]]);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('S5. người dùng tự đóng bảng thì không chép', async () => {
    share.mockRejectedValue(new DOMException('đóng', 'AbortError'));

    await expect(shareText('Phở Thìn')).resolves.toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('S6. máy không có bảng chia sẻ thì chép', async () => {
    setNavigator('share', undefined);

    await expect(shareText('Phở Thìn')).resolves.toBe('copied');
    expect(writeText).toHaveBeenCalledWith('Phở Thìn');
  });

  it('S6. bảng chia sẻ lỗi thì chép', async () => {
    share.mockRejectedValue(new DOMException('bị chặn', 'NotAllowedError'));

    await expect(shareText('Phở Thìn')).resolves.toBe('copied');
  });

  it('S6. chép cũng lỗi thì ném lỗi', async () => {
    setNavigator('share', undefined);
    writeText.mockRejectedValue(new DOMException('bị chặn', 'NotAllowedError'));

    await expect(shareText('Phở Thìn')).rejects.toThrow('bị chặn');
  });

  describe('bấm "Gửi" hai lần', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('S8. bảng đang mở, bấm lại sau 1 giây: bỏ qua, không chép', async () => {
      let closeSheet: () => void = () => undefined;
      share.mockReturnValueOnce(new Promise((resolve) => (closeSheet = resolve)));
      const first = shareText('Phở Thìn');
      vi.advanceTimersByTime(1_000);

      await expect(shareText('Phở Thìn')).resolves.toBe('cancelled');
      expect(share).toHaveBeenCalledTimes(1);
      expect(writeText).not.toHaveBeenCalled();

      closeSheet();
      await expect(first).resolves.toBe('shared');
    });

    it.each([
      ['gửi xong', () => Promise.resolve()],
      ['người dùng đóng', () => Promise.reject(new DOMException('đóng', 'AbortError'))],
    ])('S8. bảng đã đóng (%s) thì bấm lại mở bảng mới ngay', async (_case, firstResult) => {
      share.mockImplementationOnce(firstResult);
      await shareText('Phở Thìn');

      await expect(shareText('Phở Thìn')).resolves.toBe('shared');
      expect(share).toHaveBeenCalledTimes(2);
    });

    it('S8. máy không báo lại là bảng đã đóng: sau 3 giây vẫn gửi được', async () => {
      share.mockReturnValueOnce(new Promise(() => undefined));
      void shareText('Phở Thìn');
      vi.advanceTimersByTime(3_000);

      await expect(shareText('Phở Thìn')).resolves.toBe('shared');
      expect(share).toHaveBeenCalledTimes(2);
    });
  });
});
