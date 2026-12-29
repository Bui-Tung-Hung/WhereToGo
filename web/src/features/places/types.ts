import type { OpeningHours } from '../opening-hours/openingHours';
import type { PlaceFormValues } from './placeSchema';

/** Trạng thái của một địa điểm (D16 PLAN.md), loại trừ lẫn nhau. */
export type PlaceStatus = 'interested' | 'not_visited' | 'visited';

/** Trạng thái duyệt của một quán trong kho chung (P5, P7 PLAN-SELFHOST-2A.md). */
export type PlaceReviewStatus = 'pending' | 'approved' | 'rejected';

/**
 * Một địa điểm, các cột của bảng `public.places` đổi sang camelCase
 * (mục 4.1, 6.6 PLAN.md). Các trường tuỳ chọn dùng `null` giống cột DB
 * tương ứng (không phải `undefined`).
 *
 * 6 trường `rating`, `notes`, `status`, `interestScore`, `likeCount`, `favoritedAt` là dữ liệu
 * RIÊNG của người đang đăng nhập (bảng `place_user_state`, P9 PLAN-SELFHOST-2A.md); chưa có dòng
 * thì là mặc định: sao `null`, ghi chú `null`, `not_visited`, điểm 0, chưa thả tim, không Yêu thích.
 */
export interface Place {
  id: string;
  /** Người tạo quán (P8 PLAN-SELFHOST-2A.md). */
  userId: string;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  googleMapsUrl: string | null;
  googlePlaceRef: string | null;
  rating: number | null;
  priceMinVnd: number | null;
  priceMaxVnd: number | null;
  notes: string | null;
  /** Câu chuyện về địa điểm, khác Ghi chú (U25 UI-REDESIGN.md). */
  story: string | null;
  status: PlaceStatus;
  /** `null` = "chưa rõ giờ" (D18). */
  openingHours: OpeningHours | null;
  /** Điểm hứng thú cộng dồn từ các lượt vuốt (U23, U37); DB tự cập nhật, form không ghi. */
  interestScore: number;
  /** Số lượt thả tim còn tính; về 0 khi gỡ quán khỏi "Cá nhân" (P1 PLAN-Y7.md). DB tự cộng khi vuốt. */
  likeCount: number;
  /** Thời điểm đánh dấu Yêu thích (ISO); `null` = không yêu thích (U24). */
  favoritedAt: string | null;
  /** Trạng thái duyệt; chỉ manager/admin và người tạo thấy quán chưa duyệt. */
  reviewStatus: PlaceReviewStatus;
  /** Lý do từ chối (P9 PLAN-SELFHOST-2B.md); chỉ người tạo và manager/admin thấy. */
  reviewNote: string | null;
  /** Thời điểm xoá mềm (ISO, P8 PLAN-SELFHOST-2B.md); chỉ manager/admin thấy quán đã xoá. */
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Hai thứ người dùng tự thêm và gỡ được để một quán nằm trong "Cá nhân" (P4 PLAN-Y7.md). */
export type PersonalLinks = Pick<Place, 'favoritedAt' | 'likeCount'>;

/** Một ảnh của địa điểm — chỉ các trường cần cho hiển thị/thao tác danh sách ảnh. */
export interface PhotoRef {
  id: string;
  /** Đường dẫn object trong bucket `place-photos`: `<user_id>/<place_id>/<photo_id>.<đuôi>`. */
  storagePath: string;
  position: number;
  /** Thời điểm thêm ảnh (ISO), dùng để chọn "ảnh mới thêm gần đây" (U3). */
  createdAt: string;
}

/**
 * Một địa điểm kèm các quan hệ của nó, dùng để hiển thị (danh sách, chi
 * tiết): nhóm, nhãn đã gắn, ảnh, và ngày của các lần đi.
 *
 * `photoRepository.mapPlaceRow` LUÔN trả `photos` đã sắp theo `position`
 * tăng dần và `visitDates` giảm dần — không phụ thuộc thứ tự server trả về.
 */
export interface PlaceWithRelations extends Place {
  /** Id các nhóm của địa điểm (mỗi địa điểm có ít nhất một nhóm, U42). */
  categoryIds: string[];
  tagIds: string[];
  photos: PhotoRef[];
  visitDates: string[];
}

/**
 * Các trường form của một địa điểm (tạo/sửa) — chính là kiểu đã kiểm định
 * bởi `placeFormSchema` (`./placeSchema.ts`), tái xuất ở đây để phần còn lại
 * của app (`placeRepository`, `placeService`, `PlaceFormPage`) chỉ cần biết
 * đến một cái tên duy nhất, `PlaceInput`.
 */
export type PlaceInput = PlaceFormValues;

/** Phần riêng của người đang đăng nhập sửa được ở sheet "Sửa đánh giá" (P16 PLAN-SELFHOST-2A.md). */
export interface PersonalStateInput {
  status: PlaceStatus;
  rating: number | null;
  notes: string | null;
}
