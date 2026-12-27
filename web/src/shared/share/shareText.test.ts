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
});
