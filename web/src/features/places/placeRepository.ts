import { ApiError } from '../../lib/errors';
import { supabase } from '../../lib/supabaseClient';
import { assertNoError, unwrap } from '../../lib/supabaseResult';
import type { OpeningHours } from '../opening-hours/openingHours';
import type { PlacePayload } from './placePayload';
import type { Place, PlaceReviewStatus, PlaceStatus, PlaceWithRelations } from './types';

/** Các cột chung của bảng `places` (kho chung, P8 PLAN-SELFHOST-2A.md). */
interface PlaceColumnsRow {
  id: string;
  user_id: string;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  google_maps_url: string | null;
  google_place_ref: string | null;
  price_min_vnd: number | null;
  price_max_vnd: number | null;
  story: string | null;
  opening_hours: OpeningHours | null;
  review_status: string;
  review_note: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Một dòng `place_user_state`: phần riêng của người đang đăng nhập cho một quán (P9). */
interface PersonalStateRow {
  rating: number | null;
  notes: string | null;
  status: string;
  interest_score: number;
  like_count: number;
  favorited_at: string | null;
}

/** Một dòng `places` kèm các bảng con đã nhúng (RLS chỉ trả dòng `place_user_state` của mình). */
export interface PlaceRelationsRow extends PlaceColumnsRow {
  place_user_state: PersonalStateRow[];
  place_categories: { category_id: string }[];
  place_tags: { tag_id: string }[];
  photos: { id: string; storage_path: string; position: number; created_at: string }[];
  visits: { visited_on: string }[];
}

/** Các trường riêng ghi được qua `upsertPersonalState`; trường không có thì giữ nguyên. */
export interface PersonalStatePatch {
  status?: PlaceStatus;
  rating?: number | null;
  notes?: string | null;
  favoritedAt?: string | null;
  likeCount?: number;
}

const PLACE_COLUMNS =
  'id, user_id, name, address, latitude, longitude, google_maps_url, google_place_ref, ' +
  'price_min_vnd, price_max_vnd, story, opening_hours, review_status, review_note, deleted_at, ' +
  'created_at, updated_at';

const PERSONAL_STATE_COLUMNS = 'rating, notes, status, interest_score, like_count, favorited_at';

const PLACE_WITH_RELATIONS_COLUMNS = `${PLACE_COLUMNS}, place_user_state(${PERSONAL_STATE_COLUMNS}), place_categories(category_id), place_tags(tag_id), photos(id, storage_path, position, created_at), visits(visited_on)`;

/** Khoá chính của bảng `places`, có trong thông báo lỗi khi mã quán đã tồn tại. */
const PLACES_PRIMARY_KEY = 'places_pkey';

/** Phần riêng khi người đang đăng nhập chưa có dòng `place_user_state` cho quán (P9). */
const DEFAULT_PERSONAL_STATE: PersonalStateRow = {
  rating: null,
  notes: null,
  status: 'not_visited',
  interest_score: 0,
  like_count: 0,
  favorited_at: null,
};

/** Gộp cột chung của quán với phần riêng của người đang đăng nhập thành một `Place`. */
function mapPlaceColumns(row: PlaceColumnsRow, personal: PersonalStateRow): Place {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    googleMapsUrl: row.google_maps_url,
    googlePlaceRef: row.google_place_ref,
    rating: personal.rating,
    priceMinVnd: row.price_min_vnd,
    priceMaxVnd: row.price_max_vnd,
    notes: personal.notes,
    story: row.story,
    status: personal.status as PlaceStatus,
    openingHours: row.opening_hours,
    interestScore: personal.interest_score,
    likeCount: personal.like_count,
    favoritedAt: personal.favorited_at,
    reviewStatus: row.review_status as PlaceReviewStatus,
    reviewNote: row.review_note,
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Đổi một dòng `places` (kèm `place_user_state`/`place_categories`/`place_tags`/`photos`/
 * `visits` đã join) sang `PlaceWithRelations`. Phần riêng lấy từ dòng `place_user_state` đầu
 * tiên (RLS chỉ trả dòng của người đang đăng nhập); không có dòng thì dùng mặc định P9.
 *
 * LUÔN tự sắp `photos` theo `position` tăng dần và `visitDates` giảm dần
 * ngay tại đây, KHÔNG dựa vào thứ tự PostgREST trả về (dù truy vấn đã có
 * `order`, PostgREST không đảm bảo thứ tự của các bảng con được nhúng).
 */
export function mapPlaceRow(row: PlaceRelationsRow): PlaceWithRelations {
  return {
    ...mapPlaceColumns(row, row.place_user_state[0] ?? DEFAULT_PERSONAL_STATE),
    categoryIds: row.place_categories.map((placeCategory) => placeCategory.category_id),
    tagIds: row.place_tags.map((placeTag) => placeTag.tag_id),
    photos: [...row.photos]
      .sort((a, b) => a.position - b.position)
      .map((photo) => ({
        id: photo.id,
        storagePath: photo.storage_path,
        position: photo.position,
        createdAt: photo.created_at,
      })),
    visitDates: row.visits.map((visit) => visit.visited_on).sort((a, b) => b.localeCompare(a)),
  };
}

/**
 * Danh sách địa điểm cho các trang danh sách (P11 PLAN-SELFHOST-2A.md): quán đã duyệt và quán
 * chưa duyệt do chính `currentUserId` tạo, kèm quan hệ, sắp theo `updated_at` giảm dần.
 * Manager/admin KHÔNG thấy quán chờ duyệt của người khác ở đây (RLS vẫn cho mở theo id).
 * Không có quán đã xoá mềm, kể cả với manager/admin (P8 PLAN-SELFHOST-2B.md).
 */
export async function listPlaces(currentUserId: string): Promise<PlaceWithRelations[]> {
  const rows = await unwrap<PlaceRelationsRow[]>(
    supabase
      .from('places')
      .select(PLACE_WITH_RELATIONS_COLUMNS)
      .or(`review_status.eq.approved,user_id.eq.${currentUserId}`)
      .is('deleted_at', null)
      .order('updated_at', { ascending: false }),
  );
  return (rows ?? []).map(mapPlaceRow);
}

/**
 * Một địa điểm theo id, kèm quan hệ. Manager/admin mở được cả quán đã xoá mềm (P8
 * PLAN-SELFHOST-2B.md); người khác thì RLS ẩn quán đó.
 */
export async function getPlace(id: string): Promise<PlaceWithRelations> {
  const row = await unwrap<PlaceRelationsRow>(
    supabase.from('places').select(PLACE_WITH_RELATIONS_COLUMNS).eq('id', id).single(),
  );
  return mapPlaceRow(row);
}

/**
 * Tạo một quán mới qua hàm database `create_place` (P2 PLAN-SELFHOST-2B.md): một giao dịch gồm
 * quán, nhóm, nhãn, ảnh, phiên bản 1 và dòng nhật ký. Database tự đặt người tạo và trạng thái
 * duyệt (P7 PLAN-SELFHOST-2A.md). Ảnh trong `payload` phải đã nằm trên Storage.
 *
 * @param placeId Id quán do web tự sinh (để tải ảnh lên trước, P7 PLAN-SELFHOST-2B.md).
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
async function createPlaceRecord(placeId: string, payload: PlacePayload): Promise<void> {
  await assertNoError(supabase.rpc('create_place', { p_place_id: placeId, p_payload: payload }));
}

/**
 * Ghi đè phần chung của một quán qua hàm database `update_place` (P2, P3 PLAN-SELFHOST-2B.md):
 * một giao dịch gồm trường chung, nhóm, nhãn, danh sách ảnh, một phiên bản mới và dòng nhật ký.
 * Ảnh không còn trong `payload` chỉ bị gỡ khỏi quán, file vẫn giữ (P5). Chỉ manager/admin, hoặc
 * người tạo khi quán chưa được duyệt, sửa được (P6 PLAN-SELFHOST-2A.md).
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function updatePlaceRecord(placeId: string, payload: PlacePayload): Promise<void> {
  await assertNoError(supabase.rpc('update_place', { p_place_id: placeId, p_payload: payload }));
}

/** Kết quả của `saveNewPlaceRecord`; `kept_approved`: giữ bản đã được duyệt, không ghi gì. */
export type NewPlaceSaveResult = 'saved' | 'kept_approved';

/**
 * Lưu quán mới sao cho lưu lại cùng một mã không tạo ra quán thứ hai (P26 PLAN-Y11.md). Mã đã tồn tại
 * nghĩa là lần lưu trước đã tạo được quán mà app không nhận được câu trả lời, nên lần này sửa quán đó cho
 * khớp với form. Người tạo không còn quyền sửa nghĩa là quản lý đã duyệt nó.
 *
 * @throws {ApiError} Khi hàm database báo lỗi khác (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function saveNewPlaceRecord(
  placeId: string,
  payload: PlacePayload,
): Promise<NewPlaceSaveResult> {
  try {
    await createPlaceRecord(placeId, payload);
    return 'saved';
  } catch (error) {
    const isAlreadyCreated =
      error instanceof ApiError &&
      error.code === '23505' &&
      error.message.includes(PLACES_PRIMARY_KEY);
    if (!isAlreadyCreated) {
      throw error;
    }
  }
  try {
    await updatePlaceRecord(placeId, payload);
    return 'saved';
  } catch (error) {
    if (error instanceof ApiError && error.code === '42501') {
      return 'kept_approved';
    }
    throw error;
  }
}

/**
 * Ghi phần riêng của `userId` cho một quán vào `place_user_state` (thêm dòng nếu chưa có).
 * Chỉ gửi các trường có trong `patch`; trường khác giữ nguyên (hoặc mặc định khi dòng mới).
 * Không đụng tới bảng `places` nên quán không nhảy lên "Mới cập nhật" (P10).
 *
 * @returns Giá trị server đã lưu.
 */
export async function upsertPersonalState(
  userId: string,
  placeId: string,
  patch: PersonalStatePatch,
): Promise<PersonalStateRow> {
  const columns: Partial<PersonalStateRow> = {};
  if (patch.status !== undefined) {
    columns.status = patch.status;
  }
  if (patch.rating !== undefined) {
    columns.rating = patch.rating;
  }
  if (patch.notes !== undefined) {
    columns.notes = patch.notes;
  }
  if (patch.favoritedAt !== undefined) {
    columns.favorited_at = patch.favoritedAt;
  }
  if (patch.likeCount !== undefined) {
    columns.like_count = patch.likeCount;
  }
  return unwrap<PersonalStateRow>(
    supabase
      .from('place_user_state')
      .upsert(
        { user_id: userId, place_id: placeId, ...columns },
        { onConflict: 'user_id,place_id' },
      )
      .select(PERSONAL_STATE_COLUMNS)
      .single(),
  );
}

/**
 * Đặt hoặc bỏ Yêu thích của `userId` cho một quán (dữ liệu riêng, `place_user_state`).
 *
 * @returns Giá trị `favorited_at` server đã lưu.
 */
export async function updatePlaceFavorite(
  userId: string,
  id: string,
  favoritedAt: string | null,
): Promise<string | null> {
  const row = await upsertPersonalState(userId, id, { favoritedAt });
  return row.favorited_at;
}

/**
 * Xoá mềm một quán qua hàm database `delete_place` (P8 PLAN-SELFHOST-2B.md): quán biến khỏi mọi
 * danh sách, dữ liệu và ảnh giữ nguyên để manager/admin khôi phục được. Chỉ manager/admin, hoặc
 * người tạo khi quán chưa được duyệt, xoá được.
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function softDeletePlace(placeId: string): Promise<void> {
  await assertNoError(supabase.rpc('delete_place', { p_place_id: placeId }));
}
