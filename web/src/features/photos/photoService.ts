import { PhotoStorageError, toUserMessage } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { assertOnline } from '../../lib/onlineGuard';
import { getCurrentUserId } from '../auth/authService';
import type { PhotoRef } from '../places/types';
import { prepareImageForUpload } from './imageConversion';
import { deletePhotoRow, insertPhoto, listOrphanPhotoPaths } from './photoRepository';
import {
  buildPhotoPath,
  removePhotoObject,
  removePhotoObjects,
  uploadPhotoObject,
} from './photoStorage';

/** Tối đa 20 ảnh mỗi địa điểm (D23 PLAN.md). */
const MAX_PHOTOS_PER_PLACE = 20;
/** Tối đa 25 MB mỗi file (D23 PLAN.md). */
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

/** Một ảnh không thêm được, kèm lý do (D23, hoặc lỗi trong lúc chuẩn bị/tải lên). */
export interface PhotoUploadFailure {
  fileName: string;
  message: string;
}

export interface AddPhotosResult {
  successCount: number;
  errors: PhotoUploadFailure[];
}

/**
 * Thêm nhiều ảnh vào một địa điểm, lưu file trên Supabase Storage.
 *
 * - Vị trí bắt đầu = (`position` lớn nhất trong `existingPhotos`, hoặc −1) + 1;
 *   mỗi ảnh thêm thành công tiếp theo +1.
 * - Chỉ nhận `20 − existingPhotos.length` file đầu tiên (theo thứ tự trong
 *   `files`); phần dư được báo lỗi, không tải lên (D23).
 * - Mỗi file gốc phải ≤ 25 MB (kiểm trước khi nén).
 * - Chạy TUẦN TỰ từng ảnh một: nén trên máy (`prepareImageForUpload`) → tạo
 *   id ảnh và đường dẫn `<user_id>/<place_id>/<photo_id>.jpg` → tải file lên
 *   Storage → chèn dòng `photos` cùng id đó.
 * - Chèn dòng lỗi → xoá file vừa tải lên Storage (bù trừ, tránh file mồ côi)
 *   rồi ghi nhận ảnh đó là lỗi, tiếp tục ảnh kế tiếp.
 * - Tải lên mà không nhận được câu trả lời (mạng yếu): file có thể đã nằm trên
 *   Storage mà không có dòng `photos`. Ảnh vẫn bị báo lỗi; `cleanupOrphanPhotos`
 *   xoá file đó ở lần mở app sau, khi đã quá 1 giờ (P33).
 *
 * @returns Số ảnh thêm thành công và danh sách ảnh lỗi (kèm lý do).
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {AuthRequiredError} Khi không còn phiên đăng nhập.
 */
export async function addPhotos(
  placeId: string,
  files: readonly File[],
  existingPhotos: readonly PhotoRef[],
  onProgress?: (fileIndex: number, fraction: number) => void,
): Promise<AddPhotosResult> {
  assertOnline();

  const errors: PhotoUploadFailure[] = [];
  const remainingSlots = Math.max(0, MAX_PHOTOS_PER_PLACE - existingPhotos.length);
  const accepted = files.slice(0, remainingSlots);
  const rejected = files.slice(remainingSlots);
  for (const file of rejected) {
    errors.push({
      fileName: file.name,
      message: `Chỉ thêm được ${remainingSlots} ảnh (giới hạn ${MAX_PHOTOS_PER_PLACE} ảnh/địa điểm)`,
    });
  }

  const userId = await getCurrentUserId();
  let nextPosition =
    existingPhotos.length > 0 ? Math.max(...existingPhotos.map((photo) => photo.position)) + 1 : 0;
  let successCount = 0;

  for (let index = 0; index < accepted.length; index += 1) {
    const file = accepted[index];
    if (!file) {
      continue;
    }
    onProgress?.(index, 0);

    try {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        throw new PhotoStorageError('image_too_large');
      }
      const prepared = await prepareImageForUpload(file);
      const photoId = crypto.randomUUID();
      const path = buildPhotoPath(userId, placeId, photoId);

      await uploadPhotoObject(path, prepared.file);
      onProgress?.(index, 1);

      try {
        await insertPhoto({
          id: photoId,
          placeId,
          storagePath: path,
          mimeType: 'image/jpeg',
          width: prepared.width,
          height: prepared.height,
          sizeBytes: prepared.file.size,
          position: nextPosition,
        });
        successCount += 1;
        nextPosition += 1;
      } catch (insertError) {
        // Chèn dòng thất bại: xoá file mồ côi trên Storage (bù trừ).
        await removePhotoObject(path).catch((cleanupError: unknown) => {
          logger.error('orphan_photo_cleanup_failed', {
            storagePath: path,
            message: cleanupError instanceof Error ? cleanupError.message : String(cleanupError),
          });
        });
        throw insertError;
      }
    } catch (error) {
      logger.error('photo_upload_failed', { fileName: file.name, placeId });
      errors.push({ fileName: file.name, message: toUserMessage(error) });
    }
  }

  return { successCount, errors };
}

/** Xoá một ảnh: xoá file trên Storage trước, rồi mới xoá dòng dữ liệu. */
export async function removePhoto(photo: PhotoRef): Promise<void> {
  assertOnline();
  await removePhotoObject(photo.storagePath);
  await deletePhotoRow(photo.id);
}

/**
 * Xoá các file ảnh mồ côi của user đang đăng nhập (P33 PLAN-SELFHOST-1.md):
 * file trên Storage tạo trước đó hơn 1 giờ mà không có dòng `photos`, tối đa
 * 100 file mỗi lần. Gọi mỗi lần mở app từ `AuthProvider`.
 *
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {ApiError} Khi RPC `list_orphan_photo_paths` lỗi.
 * @throws {PhotoStorageError} `delete_failed` khi Storage không xoá được.
 */
export async function cleanupOrphanPhotos(): Promise<void> {
  assertOnline();
  const paths = await listOrphanPhotoPaths();
  if (paths.length === 0) {
    return;
  }
  await removePhotoObjects(paths);
  logger.info('orphan_photos_removed', { count: paths.length });
}
