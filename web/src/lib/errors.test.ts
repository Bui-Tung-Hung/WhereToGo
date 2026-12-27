import { describe, expect, it } from 'vitest';
import { ApiError, PhotoStorageError, ServerUnreachableError, toUserMessage } from './errors';

describe('toUserMessage', () => {
  it('E2. không gọi được máy chủ: nói máy chủ có thể đang nghỉ', () => {
    expect(toUserMessage(new ServerUnreachableError())).toBe(
      'Không kết nối được máy chủ. Máy chủ có thể đang nghỉ, hãy thử lại sau ít phút.',
    );
  });

  it('PT429: báo đã đạt giới hạn trong 24 giờ', () => {
    expect(toUserMessage(new ApiError(429, 'PT429'))).toBe(
      'Bạn đã đạt giới hạn trong 24 giờ, hãy thử lại sau.',
    );
  });

  it('PT403: báo tài khoản đã bị chặn', () => {
    expect(toUserMessage(new ApiError(403, 'PT403'))).toBe(
      'Tài khoản của bạn đã bị chặn, không làm được việc này.',
    );
  });

  it('upload_denied: nói rõ các lý do kho ảnh từ chối', () => {
    expect(toUserMessage(new PhotoStorageError('upload_denied'))).toBe(
      'Không tải ảnh lên được: bạn đã đủ 300 ảnh, kho ảnh đã đầy, hoặc tài khoản bị chặn.',
    );
  });
});
