import { describe, expect, it } from 'vitest';
import { buildPhotoPath, toUploadError } from './photoStorage';

const USER_ID = '0b6f2f4e-3c1a-4d5e-9f7a-1a2b3c4d5e6f';
const PLACE_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const PHOTO_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

/** Cùng mẫu với ràng buộc `photos_storage_path_format` trong DB (đuôi `.jpg`). */
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const DB_PATH_PATTERN = new RegExp(`^${UUID}/${UUID}/${UUID}\\.jpg$`);

describe('buildPhotoPath', () => {
  it('ghép đúng 3 phần theo thứ tự người dùng / địa điểm / ảnh và đuôi .jpg', () => {
    expect(buildPhotoPath('u', 'p', 'x')).toBe('u/p/x.jpg');
  });

  it('khớp mẫu đường dẫn của ràng buộc DB với UUID thật', () => {
    const path = buildPhotoPath(USER_ID, PLACE_ID, PHOTO_ID);

    expect(path).toBe(`${USER_ID}/${PLACE_ID}/${PHOTO_ID}.jpg`);
    expect(path).toMatch(DB_PATH_PATTERN);
  });
});

describe('toUploadError', () => {
  it('policy từ chối (statusCode 403 trong thân trả lời) là upload_denied', () => {
    expect(toUploadError({ statusCode: '403' }).code).toBe('upload_denied');
  });

  it('lỗi khác, hoặc không có statusCode, là upload_failed', () => {
    expect(toUploadError({ statusCode: '413' }).code).toBe('upload_failed');
    expect(toUploadError({}).code).toBe('upload_failed');
  });
});
