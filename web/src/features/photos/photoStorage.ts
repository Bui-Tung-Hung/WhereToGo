import { PhotoStorageError } from '../../lib/errors';
import { supabase } from '../../lib/supabaseClient';
import type { ThumbnailSize } from './thumbnailCache';

/** Bucket riêng tư chứa ảnh địa điểm (migration `20261208000100_photos_to_storage.sql`). */
export const PHOTO_BUCKET = 'place-photos';

/**
 * Dựng đường dẫn object của một ảnh trong bucket (P6).
 *
 * Mẫu `<user_id>/<place_id>/<photo_id>.jpg` khớp ràng buộc
 * `photos_storage_path_format` trong DB và policy Storage (thư mục đầu là id
 * người dùng, thư mục thứ hai là id địa điểm).
 *
 * @param userId - Id tài khoản đang đăng nhập.
 * @param placeId - Id địa điểm chứa ảnh.
 * @param photoId - Id dòng `photos` (tạo trên máy bằng `crypto.randomUUID`).
 * @returns Đường dẫn object, ví dụ `u/p/x.jpg`.
 */
export function buildPhotoPath(userId: string, placeId: string, photoId: string): string {
  return `${userId}/${placeId}/${photoId}.jpg`;
}

/** Mã trong thân trả lời của Storage khi policy từ chối (HTTP vẫn là 400). */
const STORAGE_DENIED_STATUS_CODE = '403';

/**
 * Phân loại lỗi tải ảnh lên: policy từ chối (đủ số ảnh, kho đầy, bị chặn — P3, P6
 * PLAN-SELFHOST-2D.md) hay lỗi khác.
 *
 * @param error - Lỗi supabase-js trả về từ `upload`.
 * @returns `PhotoStorageError` với lý do `upload_denied` hoặc `upload_failed`.
 */
export function toUploadError(error: { statusCode?: string }): PhotoStorageError {
  const reason =
    error.statusCode === STORAGE_DENIED_STATUS_CODE ? 'upload_denied' : 'upload_failed';
  return new PhotoStorageError(reason, undefined, error);
}

/**
 * Tải một file JPEG đã nén lên bucket ảnh. Không ghi đè object đã có.
 *
 * @param path - Đường dẫn object (xem {@link buildPhotoPath}).
 * @param file - File JPEG từ `prepareImageForUpload`.
 * @throws {PhotoStorageError} `upload_denied` khi policy từ chối, `upload_failed` khi Storage trả
 *   lỗi khác (xem {@link toUploadError}).
 */
export async function uploadPhotoObject(path: string, file: File): Promise<void> {
  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, file, { contentType: 'image/jpeg', upsert: false });
  if (error) {
    throw toUploadError(error);
  }
}

/**
 * Xoá nhiều object ảnh khỏi bucket trong một lần gọi. Object không còn tồn
 * tại không bị coi là lỗi.
 *
 * @param paths - Các đường dẫn object cần xoá.
 * @throws {PhotoStorageError} `delete_failed` khi Storage trả lỗi.
 */
export async function removePhotoObjects(paths: readonly string[]): Promise<void> {
  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([...paths]);
  if (error) {
    throw new PhotoStorageError('delete_failed', undefined, error);
  }
}

/**
 * Tải ảnh đã thu nhỏ (imgproxy, P7): vừa khung `size`×`size`, giữ tỉ lệ.
 *
 * @param path - Đường dẫn object ảnh.
 * @param size - Cạnh dài tối đa của ảnh trả về (px).
 * @returns Blob ảnh đã thu nhỏ.
 * @throws {PhotoStorageError} `download_failed` khi Storage trả lỗi hoặc không có dữ liệu.
 */
export async function downloadPhotoBlob(path: string, size: ThumbnailSize): Promise<Blob> {
  const { data, error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .download(path, { transform: { width: size, height: size, resize: 'contain' } });
  if (error || !data) {
    throw new PhotoStorageError('download_failed', undefined, error);
  }
  return data;
}
