import { supabase } from '../../lib/supabaseClient';
import { assertNoError, unwrap } from '../../lib/supabaseResult';
import type { OpeningHours } from '../opening-hours/openingHours';
import type {
  Place,
  PlaceInput,
  PlaceReviewStatus,
  PlaceStatus,
  PlaceWithRelations,
} from './types';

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
  created_at: string;
  updated_at: string;
}

/** Một dòng `place_user_state`: phần riêng của người đang đăng nhập cho một quán (P9). */
interface PersonalStateRow {
  rating: number | null;
  notes: string | null;
  status: string;
  interest_score: number;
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
}

const PLACE_COLUMNS =
  'id, user_id, name, address, latitude, longitude, google_maps_url, google_place_ref, ' +
  'price_min_vnd, price_max_vnd, story, opening_hours, review_status, created_at, updated_at';

const PERSONAL_STATE_COLUMNS = 'rating, notes, status, interest_score, favorited_at';

const PLACE_WITH_RELATIONS_COLUMNS = `${PLACE_COLUMNS}, place_user_state(${PERSONAL_STATE_COLUMNS}), place_categories(category_id), place_tags(tag_id), photos(id, storage_path, position, created_at), visits(visited_on)`;

/** Phần riêng khi người đang đăng nhập chưa có dòng `place_user_state` cho quán (P9). */
const DEFAULT_PERSONAL_STATE: PersonalStateRow = {
  rating: null,
  notes: null,
  status: 'not_visited',
  interest_score: 0,
  favorited_at: null,
};

/** Bảng nối giữa địa điểm và nhóm/nhãn, cùng tên cột id phía bên kia. */
type JoinTable = 'place_tags' | 'place_categories';
type JoinColumn = 'tag_id' | 'category_id';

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
    favoritedAt: personal.favorited_at,
    reviewStatus: row.review_status as PlaceReviewStatus,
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
 * Chuyển các trường chung của `PlaceInput` (camelCase) sang tên cột của bảng `places`
 * (snake_case). Phần riêng (sao, ghi chú, trạng thái) ghi riêng qua `upsertPersonalState`;
 * `user_id`, `review_status`, `created_at` do database đặt (P7 PLAN-SELFHOST-2A.md).
 */
function toPlaceColumns(
  input: PlaceInput,
): Omit<PlaceColumnsRow, 'id' | 'user_id' | 'review_status' | 'created_at' | 'updated_at'> {
  return {
    name: input.name,
    address: input.address,
    latitude: input.latitude,
    longitude: input.longitude,
    google_maps_url: input.googleMapsUrl,
    google_place_ref: input.googlePlaceRef,
    price_min_vnd: input.priceMinVnd,
    price_max_vnd: input.priceMaxVnd,
    story: input.story,
    opening_hours: input.openingHours,
  };
}

/**
 * Danh sách địa điểm cho các trang danh sách (P11 PLAN-SELFHOST-2A.md): quán đã duyệt và quán
 * chưa duyệt do chính `currentUserId` tạo, kèm quan hệ, sắp theo `updated_at` giảm dần.
 * Manager/admin KHÔNG thấy quán chờ duyệt của người khác ở đây (RLS vẫn cho mở theo id).
 */
export async function listPlaces(currentUserId: string): Promise<PlaceWithRelations[]> {
  const rows = await unwrap<PlaceRelationsRow[]>(
    supabase
      .from('places')
      .select(PLACE_WITH_RELATIONS_COLUMNS)
      .or(`review_status.eq.approved,user_id.eq.${currentUserId}`)
      .order('updated_at', { ascending: false }),
  );
  return (rows ?? []).map(mapPlaceRow);
}

/** Một địa điểm theo id, kèm quan hệ. */
export async function getPlace(id: string): Promise<PlaceWithRelations> {
  const row = await unwrap<PlaceRelationsRow>(
    supabase.from('places').select(PLACE_WITH_RELATIONS_COLUMNS).eq('id', id).single(),
  );
  return mapPlaceRow(row);
}

/**
 * Tạo một địa điểm mới, chỉ các trường chung (chưa gắn phần riêng/nhóm/nhãn/ảnh — xem
 * `placeService.createPlace`). Database tự đặt người tạo và trạng thái duyệt (P7).
 *
 * @returns Id của địa điểm mới.
 */
export async function insertPlace(input: PlaceInput): Promise<string> {
  const row = await unwrap<{ id: string }>(
    supabase.from('places').insert(toPlaceColumns(input)).select('id').single(),
  );
  return row.id;
}

/**
 * Cập nhật các trường chung của một địa điểm đã có (không đụng tới phần riêng/nhóm/nhãn/ảnh/
 * lần đi). RLS chỉ cho manager/admin, hoặc người tạo khi quán chưa được duyệt (P6).
 *
 * @returns Id của địa điểm.
 */
export async function updatePlace(id: string, input: PlaceInput): Promise<string> {
  const row = await unwrap<{ id: string }>(
    supabase.from('places').update(toPlaceColumns(input)).eq('id', id).select('id').single(),
  );
  return row.id;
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
 * Xoá hẳn một địa điểm (`on delete cascade` tự xoá phần riêng/nhóm/nhãn/ảnh/lần đi/lượt vuốt
 * của mọi người). RLS chỉ cho manager/admin, hoặc người tạo khi quán chưa được duyệt (P6).
 */
export async function deletePlaceRow(id: string): Promise<void> {
  await assertNoError(supabase.from('places').delete().eq('id', id));
}

/**
 * Đồng bộ các dòng của một bảng nối về đúng danh sách `ids`: xoá các dòng
 * thừa, chèn các dòng còn thiếu (không đụng tới các dòng đã đúng sẵn).
 */
async function replaceJoinRows(
  table: JoinTable,
  column: JoinColumn,
  placeId: string,
  ids: readonly string[],
): Promise<void> {
  const existingRows = await unwrap<Record<string, string>[]>(
    supabase.from(table).select(column).eq('place_id', placeId),
  );
  const existingIds = new Set(
    (existingRows ?? []).map((row) => row[column]).filter((id): id is string => id !== undefined),
  );
  const nextIds = new Set(ids);

  const idsToRemove = [...existingIds].filter((id) => !nextIds.has(id));
  const idsToAdd = [...nextIds].filter((id) => !existingIds.has(id));

  if (idsToRemove.length > 0) {
    await assertNoError(
      supabase.from(table).delete().eq('place_id', placeId).in(column, idsToRemove),
    );
  }
  if (idsToAdd.length > 0) {
    await assertNoError(
      supabase.from(table).insert(idsToAdd.map((id) => ({ place_id: placeId, [column]: id }))),
    );
  }
}

/** Đồng bộ nhãn của một địa điểm về đúng danh sách `tagIds`. */
export async function replacePlaceTags(placeId: string, tagIds: readonly string[]): Promise<void> {
  await replaceJoinRows('place_tags', 'tag_id', placeId, tagIds);
}

/** Đồng bộ nhóm của một địa điểm về đúng danh sách `categoryIds`. */
export async function replacePlaceCategories(
  placeId: string,
  categoryIds: readonly string[],
): Promise<void> {
  await replaceJoinRows('place_categories', 'category_id', placeId, categoryIds);
}
