import { assertOnline } from '../../lib/onlineGuard';
import { getCurrentUserId } from '../auth/authService';
import { addPhotos, removePhoto, type PhotoUploadFailure } from '../photos/photoService';
import {
  deletePlaceRow,
  getPlace,
  insertPlace,
  replacePlaceCategories,
  replacePlaceTags,
  updatePlace as updatePlaceRow,
  updatePlaceFavorite,
  upsertPersonalState,
} from './placeRepository';
import type { PersonalStateInput, PlaceInput, PhotoRef, PlaceWithRelations } from './types';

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
 * Tạo một địa điểm mới: chèn dòng `places` → gắn nhãn → gắn nhóm → ghi phần riêng (trạng
 * thái, sao, ghi chú của form) → thêm ảnh (mục 6.6 PLAN.md). Ảnh lỗi không làm hỏng việc tạo
 * địa điểm (D23). Quán do manager/admin tạo được duyệt ngay, còn lại chờ duyệt (P7
 * PLAN-SELFHOST-2A.md).
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function createPlace(
  input: PlaceInput,
  photos: readonly File[],
  onProgress?: PhotoUploadProgress,
): Promise<SavePlaceResult> {
  assertOnline();
  const placeId = await insertPlace(input);
  await replacePlaceTags(placeId, input.tagIds);
  await replacePlaceCategories(placeId, input.categoryIds);
  await upsertPersonalState(await getCurrentUserId(), placeId, toPersonalState(input));
  const { errors } = await addPhotos(placeId, photos, [], onProgress);
  return { placeId, photoErrors: errors };
}

/**
 * Cập nhật một địa điểm đã có: cập nhật các cột chung → đồng bộ nhãn → đồng bộ nhóm → ghi
 * phần riêng → xoá các ảnh bị gỡ → thêm ảnh mới (mục 6.6 PLAN.md). Vị trí cho ảnh mới được
 * tính dựa trên danh sách ảnh còn lại SAU khi đã xoá (đọc lại từ server để luôn
 * đúng, không dựa vào trạng thái phía client). Chỉ manager/admin, hoặc người tạo khi quán
 * chưa được duyệt, sửa được (P6 PLAN-SELFHOST-2A.md); người khác dùng `updatePersonalState`.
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
  const placeId = await updatePlaceRow(id, input);
  await replacePlaceTags(id, input.tagIds);
  await replacePlaceCategories(id, input.categoryIds);
  await upsertPersonalState(await getCurrentUserId(), id, toPersonalState(input));
  for (const photo of removedPhotos) {
    await removePhoto(photo);
  }
  const current = await getPlace(id);
  const { errors } = await addPhotos(id, newPhotos, current.photos, onProgress);
  return { placeId, photoErrors: errors };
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
 * Xoá một địa điểm: xoá từng ảnh trên Storage trước, rồi xoá dòng `places`
 * (RLS + `on delete cascade` dọn các dòng con). Chỉ manager/admin, hoặc người tạo khi quán
 * chưa được duyệt, xoá được (P6 PLAN-SELFHOST-2A.md).
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function deletePlace(place: PlaceWithRelations): Promise<void> {
  assertOnline();
  for (const photo of place.photos) {
    await removePhoto(photo);
  }
  await deletePlaceRow(place.id);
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
