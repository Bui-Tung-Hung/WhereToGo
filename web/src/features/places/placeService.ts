import { assertOnline } from '../../lib/onlineGuard';
import { getCurrentUserId } from '../auth/authService';
import {
  discardUploadedPhotos,
  uploadPhotos,
  type PhotoUploadFailure,
} from '../photos/photoService';
import { buildPlacePayload, toPayloadPhoto } from './placePayload';
import {
  createPlaceRecord,
  getPlace,
  softDeletePlace,
  updatePlaceFavorite,
  updatePlaceRecord,
  upsertPersonalState,
} from './placeRepository';
import type { PersonalStateInput, PlaceInput, PhotoRef } from './types';

/** Tiến độ tải ảnh lên: chỉ số file (0-based trong lần gọi này) và phần trăm hoàn thành (0–1). */
export type PhotoUploadProgress = (fileIndex: number, fraction: number) => void;

/** Kết quả của một lần lưu (tạo hoặc sửa) địa điểm. */
export interface SavePlaceResult {
  placeId: string;
  /** Ảnh không thêm được (D23) — địa điểm vẫn được lưu, nơi gọi tự báo số ảnh lỗi bằng toast. */
  photoErrors: PhotoUploadFailure[];
}

/** Phần riêng (trạng thái, sao, ghi chú) trong form địa điểm. */
function toPersonalState(input: PlaceInput): PersonalStateInput {
  return { status: input.status, rating: input.rating, notes: input.notes };
}

/**
 * Tạo một địa điểm mới (P2, P7 PLAN-SELFHOST-2B.md): web tự sinh id quán → tải ảnh lên Storage →
 * gọi `create_place` (một giao dịch: quán, nhóm, nhãn, ảnh, phiên bản 1, nhật ký) → ghi phần
 * riêng (trạng thái, sao, ghi chú của form). Ảnh lỗi không làm hỏng việc tạo địa điểm (D23).
 * Quán do manager/admin tạo được duyệt ngay, còn lại chờ duyệt (P7 PLAN-SELFHOST-2A.md).
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function createPlace(
  input: PlaceInput,
  photos: readonly File[],
  onProgress?: PhotoUploadProgress,
): Promise<SavePlaceResult> {
  assertOnline();
  const placeId = crypto.randomUUID();
  const { uploaded, errors } = await uploadPhotos(placeId, photos, 0, onProgress);
  try {
    await createPlaceRecord(placeId, buildPlacePayload(input, uploaded));
  } catch (error) {
    // Hàm lưu lỗi: xoá ngay các file vừa tải lên (P7 PLAN-SELFHOST-2B.md).
    await discardUploadedPhotos(uploaded);
    throw error;
  }
  await upsertPersonalState(await getCurrentUserId(), placeId, toPersonalState(input));
  return { placeId, photoErrors: errors };
}

/**
 * Cập nhật một địa điểm đã có (P2, P4 PLAN-SELFHOST-2B.md): đọc lại ảnh hiện có từ server → bỏ
 * các ảnh bị gỡ → tải ảnh mới lên → gọi `update_place` với đủ trạng thái (một giao dịch, một
 * phiên bản mới) → ghi phần riêng. Ảnh bị gỡ chỉ rời khỏi quán, file vẫn giữ để còn khôi phục
 * bản cũ (P5). Chỉ manager/admin, hoặc người tạo khi quán chưa được duyệt, sửa được (P6
 * PLAN-SELFHOST-2A.md); người khác dùng `updatePersonalState`.
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function updatePlace(
  id: string,
  input: PlaceInput,
  newPhotos: readonly File[],
  removedPhotos: readonly PhotoRef[],
  onProgress?: PhotoUploadProgress,
): Promise<SavePlaceResult> {
  assertOnline();
  const current = await getPlace(id);
  const removedIds = new Set(removedPhotos.map((photo) => photo.id));
  const keptPhotos = current.photos
    .filter((photo) => !removedIds.has(photo.id))
    .map(toPayloadPhoto);
  const { uploaded, errors } = await uploadPhotos(id, newPhotos, keptPhotos.length, onProgress);
  try {
    await updatePlaceRecord(id, buildPlacePayload(input, [...keptPhotos, ...uploaded]));
  } catch (error) {
    // Hàm lưu lỗi: xoá ngay các file vừa tải lên (P7 PLAN-SELFHOST-2B.md).
    await discardUploadedPhotos(uploaded);
    throw error;
  }
  await upsertPersonalState(await getCurrentUserId(), id, toPersonalState(input));
  return { placeId: id, photoErrors: errors };
}

/**
 * Ghi phần riêng (trạng thái, sao, ghi chú) của người đang đăng nhập cho một quán, dùng ở
 * sheet "Sửa đánh giá" (P16 PLAN-SELFHOST-2A.md). Ai thấy quán cũng ghi được.
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function updatePersonalState(
  placeId: string,
  input: PersonalStateInput,
): Promise<void> {
  assertOnline();
  await upsertPersonalState(await getCurrentUserId(), placeId, input);
}

/**
 * Xoá mềm một địa điểm (P8 PLAN-SELFHOST-2B.md): quán biến khỏi danh sách, dữ liệu và ảnh giữ
 * nguyên để manager/admin khôi phục. Chỉ manager/admin, hoặc người tạo khi quán chưa được duyệt,
 * xoá được (P6 PLAN-SELFHOST-2A.md).
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function deletePlace(placeId: string): Promise<void> {
  assertOnline();
  await softDeletePlace(placeId);
}

/**
 * Đặt hoặc bỏ Yêu thích cho một địa điểm (U24); Yêu thích là dữ liệu riêng của người đang
 * đăng nhập.
 *
 * @returns Giá trị `favoritedAt` server đã lưu (`null` khi bỏ Yêu thích).
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function setFavorite(id: string, favorited: boolean): Promise<string | null> {
  assertOnline();
  return updatePlaceFavorite(
    await getCurrentUserId(),
    id,
    favorited ? new Date().toISOString() : null,
  );
}
