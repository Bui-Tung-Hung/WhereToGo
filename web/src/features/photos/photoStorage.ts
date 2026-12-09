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

/**
 * Tải một file JPEG đã nén lên bucket ảnh. Không ghi đè object đã có.
 *
 * @param path - Đường dẫn object (xem {@link buildPhotoPath}).
 * @param file - File JPEG từ `prepareImageForUpload`.
 * @throws {PhotoStorageError} `upload_failed` khi Storage trả lỗi.
 */
export async function uploadPhotoObject(path: string, file: File): Promise<void> {
  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(path, file, { contentType: 'image/jpeg', upsert: false });
  if (error) {
    throw new PhotoStorageError('upload_failed', undefined, error);
  }
}

/**
 * Xoá một object ảnh khỏi bucket. Object không còn tồn tại không bị coi là
 * lỗi (Storage trả danh sách rỗng).
 *
 * @param path - Đường dẫn object cần xoá.
 * @throws {PhotoStorageError} `delete_failed` khi Storage trả lỗi.
 */
export async function removePhotoObject(path: string): Promise<void> {
  await removePhotoObjects([path]);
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
