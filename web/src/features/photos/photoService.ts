import { PhotoStorageError, toUserMessage } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { assertOnline } from '../../lib/onlineGuard';
import { getCurrentUserId } from '../auth/authService';
import type { PlacePayloadPhoto } from '../places/placePayload';
import { prepareImageForUpload } from './imageConversion';
import { listOrphanPhotoPaths } from './photoRepository';
import { buildPhotoPath, removePhotoObjects, uploadPhotoObject } from './photoStorage';

/** Tối đa 20 ảnh mỗi địa điểm (D23 PLAN.md). */
const MAX_PHOTOS_PER_PLACE = 20;
/** Tối đa 25 MB mỗi file (D23 PLAN.md). */
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

/** Một ảnh không thêm được, kèm lý do (D23, hoặc lỗi trong lúc chuẩn bị/tải lên). */
export interface PhotoUploadFailure {
  fileName: string;
  message: string;
}

export interface UploadPhotosResult {
  /** Ảnh đã tải lên Storage, theo thứ tự trong `files`; chưa gắn vào quán. */
  uploaded: PlacePayloadPhoto[];
  errors: PhotoUploadFailure[];
}

/**
 * Tải nhiều ảnh của một địa điểm lên Supabase Storage, CHƯA gắn vào quán (P7
 * PLAN-SELFHOST-2B.md): nơi gọi đưa `uploaded` vào dữ liệu quán rồi gọi hàm lưu của database.
 *
 * - Chỉ nhận `20 − existingCount` file đầu tiên (theo thứ tự trong `files`); phần dư được báo
 *   lỗi, không tải lên (D23).
 * - Mỗi file gốc phải ≤ 25 MB (kiểm trước khi nén).
 * - Chạy TUẦN TỰ từng ảnh một: nén trên máy (`prepareImageForUpload`) → tạo id ảnh và đường dẫn
 *   `<user_id>/<place_id>/<photo_id>.jpg` → tải file lên Storage.
 * - Ảnh lỗi được ghi nhận kèm lý do, tiếp tục ảnh kế tiếp.
 * - Tải lên mà không nhận được câu trả lời (mạng yếu): file có thể đã nằm trên Storage mà không
 *   được gắn vào quán. `cleanupOrphanPhotos` xoá file đó ở lần mở app sau, khi đã quá 1 giờ (P6).
 *
 * @param existingCount Số ảnh quán còn giữ lại (tính vào giới hạn 20 ảnh).
 * @returns Ảnh đã tải lên và danh sách ảnh lỗi (kèm lý do).
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {AuthRequiredError} Khi không còn phiên đăng nhập.
 */
export async function uploadPhotos(
  placeId: string,
  files: readonly File[],
  existingCount: number,
  onProgress?: (fileIndex: number, fraction: number) => void,
): Promise<UploadPhotosResult> {
  assertOnline();

  const errors: PhotoUploadFailure[] = [];
  const remainingSlots = Math.max(0, MAX_PHOTOS_PER_PLACE - existingCount);
  const accepted = files.slice(0, remainingSlots);
  const rejected = files.slice(remainingSlots);
  for (const file of rejected) {
    errors.push({
      fileName: file.name,
      message: `Chỉ thêm được ${remainingSlots} ảnh (giới hạn ${MAX_PHOTOS_PER_PLACE} ảnh/địa điểm)`,
    });
  }

  const userId = await getCurrentUserId();
  const uploaded: PlacePayloadPhoto[] = [];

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

      uploaded.push({
        id: photoId,
        storage_path: path,
        mime_type: 'image/jpeg',
        width: prepared.width,
        height: prepared.height,
        size_bytes: prepared.file.size,
      });
    } catch (error) {
      logger.error('photo_upload_failed', { fileName: file.name, placeId });
      errors.push({ fileName: file.name, message: toUserMessage(error) });
    }
  }

  return { uploaded, errors };
}

/**
 * Xoá các file vừa tải lên khi hàm lưu quán lỗi (bù trừ, tránh file mồ côi). Không ném lỗi:
 * lỗi chỉ được ghi log, file còn sót thì `cleanupOrphanPhotos` dọn sau (P7 PLAN-SELFHOST-2B.md).
 */
export async function discardUploadedPhotos(photos: readonly PlacePayloadPhoto[]): Promise<void> {
  if (photos.length === 0) {
    return;
  }
  try {
    await removePhotoObjects(photos.map((photo) => photo.storage_path));
  } catch (error) {
    logger.error('uploaded_photo_cleanup_failed', {
      count: photos.length,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

/** Kết quả của `withUploadedPhotos`: kết quả của hàm lưu và các ảnh không thêm được. */
export interface WithUploadedPhotosResult<T> {
  result: T;
  photoErrors: PhotoUploadFailure[];
}

/**
 * Tải ảnh mới lên rồi mới gọi hàm lưu của database (P7 PLAN-SELFHOST-2B.md), dùng chung cho tạo
 * quán, sửa quán và đề xuất sửa: tải `newPhotos` bằng `uploadPhotos` (số ảnh đã có = số ảnh giữ
 * lại) → gọi `save` với ảnh giữ lại nối ảnh mới → `save` lỗi thì xoá ngay các file vừa tải
 * (`discardUploadedPhotos`) rồi ném lại lỗi.
 *
 * @param placeId Id quán (thư mục ảnh `<mình>/<quán>/`).
 * @param keptPhotos Ảnh quán còn giữ lại, theo thứ tự hiện.
 * @param newPhotos File ảnh mới, theo thứ tự chọn.
 * @param onProgress Tiến độ tải từng file.
 * @param save Hàm lưu, nhận danh sách ảnh cuối cùng theo thứ tự hiện.
 * @throws Lỗi của `uploadPhotos` (offline, hết phiên) hoặc của `save`.
 */
export async function withUploadedPhotos<T>(
  placeId: string,
  keptPhotos: readonly PlacePayloadPhoto[],
  newPhotos: readonly File[],
  onProgress: ((fileIndex: number, fraction: number) => void) | undefined,
  save: (photos: PlacePayloadPhoto[]) => Promise<T>,
): Promise<WithUploadedPhotosResult<T>> {
  const { uploaded, errors } = await uploadPhotos(
    placeId,
    newPhotos,
    keptPhotos.length,
    onProgress,
  );
  try {
    const result = await save([...keptPhotos, ...uploaded]);
    return { result, photoErrors: errors };
  } catch (error) {
    // Hàm lưu lỗi: xoá ngay các file vừa tải lên (P7 PLAN-SELFHOST-2B.md).
    await discardUploadedPhotos(uploaded);
    throw error;
  }
}

/**
 * Xoá các file ảnh mồ côi của user đang đăng nhập (P33 PLAN-SELFHOST-1.md, P6
 * PLAN-SELFHOST-2B.md): file trong thư mục của mình, tạo trước đó hơn 1 giờ, không đang dùng
 * (không có dòng `photos`, không nằm trong phiên bản nào của quán, không nằm trong đề xuất sửa
 * đang chờ), tối đa 100 file mỗi lần. Gọi mỗi lần mở app từ `AuthProvider`.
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
