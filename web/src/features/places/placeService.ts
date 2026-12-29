import { assertOnline } from '../../lib/onlineGuard';
import { getCurrentUserId } from '../auth/authService';
import { withUploadedPhotos, type PhotoUploadFailure } from '../photos/photoService';
import { buildPlacePayload, keptPayloadPhotos } from './placePayload';
import {
  getPlace,
  saveNewPlaceRecord,
  softDeletePlace,
  updatePlaceFavorite,
  updatePlaceRecord,
  upsertPersonalState,
} from './placeRepository';
import type { PersonalLinks, PersonalStateInput, PlaceInput, PhotoRef } from './types';

/** Tiến độ tải ảnh lên: chỉ số file (0-based trong lần gọi này) và phần trăm hoàn thành (0–1). */
export type PhotoUploadProgress = (fileIndex: number, fraction: number) => void;

/** Kết quả của một lần lưu (tạo hoặc sửa) địa điểm. */
export interface SavePlaceResult {
  placeId: string;
  /** Ảnh không thêm được (D23) — địa điểm vẫn được lưu, nơi gọi tự báo số ảnh lỗi bằng toast. */
  photoErrors: PhotoUploadFailure[];
  /**
   * `true` khi quán đã được tạo từ lần lưu trước và quản lý đã duyệt: phần chung giữ nguyên bản đã duyệt,
   * chỉ phần riêng được lưu (P26 PLAN-Y11.md).
   */
  keptApproved?: boolean;
}

/** Phần riêng (trạng thái, sao, ghi chú) trong form địa điểm. */
function toPersonalState(input: PlaceInput): PersonalStateInput {
  return { status: input.status, rating: input.rating, notes: input.notes };
}

/**
 * Tạo một địa điểm mới (P2, P7 PLAN-SELFHOST-2B.md): tải ảnh lên Storage → gọi `create_place` (một
 * giao dịch: quán, nhóm, nhãn, ảnh, phiên bản 1, nhật ký) → ghi phần riêng (trạng thái, sao, ghi chú
 * của form). Ảnh lỗi không làm hỏng việc tạo địa điểm (D23). Quán do manager/admin tạo được duyệt
 * ngay, còn lại chờ duyệt (P7 PLAN-SELFHOST-2A.md).
 *
 * @param placeId Id quán do web tự sinh. Lưu lại sau lỗi thì đưa đúng id cũ, để không tạo quán thứ hai
 *   (P26 PLAN-Y11.md).
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function createPlace(
  placeId: string,
  input: PlaceInput,
  photos: readonly File[],
  onProgress?: PhotoUploadProgress,
): Promise<SavePlaceResult> {
  assertOnline();
  const { result, photoErrors } = await withUploadedPhotos(
    placeId,
    [],
    photos,
    onProgress,
    (allPhotos) => saveNewPlaceRecord(placeId, buildPlacePayload(input, allPhotos)),
  );
  await upsertPersonalState(await getCurrentUserId(), placeId, toPersonalState(input));
  return { placeId, photoErrors, keptApproved: result === 'kept_approved' };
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
  const keptPhotos = keptPayloadPhotos(current.photos, removedPhotos);
  const { photoErrors } = await withUploadedPhotos(
    id,
    keptPhotos,
    newPhotos,
    onProgress,
    (allPhotos) => updatePlaceRecord(id, buildPlacePayload(input, allPhotos)),
  );
  await upsertPersonalState(await getCurrentUserId(), id, toPersonalState(input));
  return { placeId: id, photoErrors };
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

/**
 * Ghi ngôi sao và số lượt thả tim của người đang đăng nhập cho một quán: gỡ quán khỏi "Cá nhân", hoặc trả
 * lại như trước khi gỡ (P4, P17 PLAN-Y7.md).
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function savePersonalLinks(placeId: string, links: PersonalLinks): Promise<void> {
  assertOnline();
  await upsertPersonalState(await getCurrentUserId(), placeId, links);
}
