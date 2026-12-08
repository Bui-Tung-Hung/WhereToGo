import { PhotoStorageError } from '../../lib/errors';

/** Ảnh trên 8192×8192 điểm ảnh không được chuyển đổi (giới hạn an toàn cho canvas). */
const MAX_PIXEL_COUNT = 67_108_864;

/** Cạnh dài tối đa của ảnh sau khi nén (px, P4). */
const MAX_LONG_EDGE_PX = 2560;

/** Chất lượng JPEG khi xuất từ canvas (P4). */
const JPEG_QUALITY = 0.85;

/** Các định dạng ảnh nhận vào; mọi ảnh đều được xuất lại thành JPEG. */
const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

/** iOS có thể trả `type` rỗng cho HEIC, nên nhận diện thêm bằng đuôi file. */
const HEIC_EXTENSION_PATTERN = /\.(heic|heif)$/i;

/** Đuôi file bất kỳ (bỏ đi trước khi gắn `.jpg`). */
const FILE_EXTENSION_PATTERN = /\.[^.]+$/;

/** Ảnh đã nén, sẵn sàng tải lên Storage. */
export interface PreparedImage {
  /** File JPEG đã nén. */
  file: File;
  /** Chiều rộng sau khi nén (px). */
  width: number;
  /** Chiều cao sau khi nén (px). */
  height: number;
}

function isAcceptedFile(file: File): boolean {
  return ACCEPTED_MIME_TYPES.has(file.type) || HEIC_EXTENSION_PATTERN.test(file.name);
}

/**
 * Nén một file ảnh trên máy trước khi tải lên Supabase Storage (P4).
 *
 * Mọi ảnh nhận vào (JPEG, PNG, WebP, HEIC/HEIF) đều được vẽ lại lên canvas
 * nền trắng, thu nhỏ để cạnh dài tối đa {@link MAX_LONG_EDGE_PX} px rồi xuất
 * JPEG chất lượng {@link JPEG_QUALITY}. Mục đích: giảm dung lượng lưu trên
 * laptop và giảm thời gian tải lên khi dùng 4G.
 *
 * @param file - File người dùng chọn.
 * @returns File JPEG đã nén kèm kích thước sau khi nén.
 * @throws {PhotoStorageError} `unsupported_type` (định dạng khác),
 *   `decode_failed` (trình duyệt không đọc được ảnh hoặc không xuất được
 *   JPEG), `image_too_large` (quá {@link MAX_PIXEL_COUNT} điểm ảnh).
 */
export async function prepareImageForUpload(file: File): Promise<PreparedImage> {
  if (!isAcceptedFile(file)) {
    throw new PhotoStorageError('unsupported_type');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch (cause) {
    throw new PhotoStorageError('decode_failed', undefined, cause);
  }

  try {
    if (bitmap.width * bitmap.height > MAX_PIXEL_COUNT) {
      throw new PhotoStorageError('image_too_large');
    }

    const scale = Math.min(1, MAX_LONG_EDGE_PX / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new PhotoStorageError('decode_failed');
    }
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
    );
    if (!blob) {
      throw new PhotoStorageError('decode_failed');
    }

    const baseName = file.name.replace(FILE_EXTENSION_PATTERN, '') || 'photo';
    return {
      file: new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }),
      width,
      height,
    };
  } finally {
    bitmap.close();
  }
}
