import { z } from 'zod';
import { isSupportedMapsUrl } from '../maps-link/parseGoogleMapsUrl';
import { validateWeek, type OpeningHours } from '../opening-hours/openingHours';

/** `PlaceStatus` lặp lại dưới dạng literal (thay vì import từ `./types`) để tránh vòng lặp
 * import `types.ts` → `placeSchema.ts` → `types.ts` (`types.ts` tái xuất `PlaceInput` từ đây). */
const PLACE_STATUSES = ['interested', 'not_visited', 'visited'] as const;

const latitudeSchema = z.number().min(-90).max(90).nullable();

/** Giá VNĐ: số nguyên không âm, hoặc `null` khi chưa nhập (D20 PLAN.md). */
const vndAmountSchema = z.number().int().min(0).nullable();

/**
 * Zod schema cho form địa điểm (mục 6.6 PLAN.md). Đây là NGUỒN CHUẨN cho
 * kiểu `PlaceInput` (`./types.ts` tái xuất `PlaceFormValues` bên dưới) —
 * tránh hai định nghĩa kiểu trôi dạt khỏi nhau.
 *
 * Quy ước: các trường text tuỳ chọn (`address`, `googleMapsUrl`,
 * `googlePlaceRef`, `notes`, `story`) dùng `null` cho "chưa nhập", giống cột DB
 * tương ứng — nơi hiển thị (form) tự quy đổi `null` ⇄ `''` khi cần, cùng
 * cách `PriceRangeInput` đã làm với `number | null`.
 */
export const placeFormSchema = z
  .object({
    name: z.string().trim().min(1, 'Tên không được để trống').max(200, 'Tên tối đa 200 ký tự'),
    address: z.string().max(500, 'Địa chỉ tối đa 500 ký tự').nullable(),
    latitude: latitudeSchema,
    longitude: z.number().min(-180).max(180).nullable(),
    googleMapsUrl: z
      .string()
      .trim()
      .max(2000)
      .nullable()
      .refine((value) => value === null || isSupportedMapsUrl(value), {
        message: 'Link Google Maps không hợp lệ',
      }),
    googlePlaceRef: z.string().max(300).nullable(),
    rating: z.number().int().min(1).max(5).nullable(),
    priceMinVnd: vndAmountSchema,
    priceMaxVnd: vndAmountSchema,
    notes: z.string().max(5000, 'Ghi chú tối đa 5000 ký tự').nullable(),
    story: z.string().max(5000, 'Câu chuyện tối đa 5000 ký tự').nullable(),
    status: z.enum(PLACE_STATUSES),
    openingHours: z
      .custom<OpeningHours | null>()
      .nullable()
      .refine((value) => value === null || validateWeek(value), {
        message: 'Giờ mở cửa không hợp lệ',
      }),
    categoryIds: z.array(z.string().uuid()).min(1, 'Chọn ít nhất một nhóm'),
    tagIds: z.array(z.string().uuid()),
  })
  .refine((data) => (data.latitude === null) === (data.longitude === null), {
    message: 'Cần nhập đủ vĩ độ và kinh độ, hoặc để trống cả hai',
    path: ['latitude'],
  })
  .refine(
    (data) =>
      data.priceMinVnd === null ||
      data.priceMaxVnd === null ||
      data.priceMinVnd <= data.priceMaxVnd,
    { message: 'Giá thấp nhất phải nhỏ hơn hoặc bằng giá cao nhất', path: ['priceMinVnd'] },
  );

/**
 * Schema cho quán mới và cho quán đang có vị trí (P31, P32 PLAN-Y2.md): như `placeFormSchema`,
 * thêm điều kiện phải có vị trí. Điều kiện nằm ở chính trường `latitude` để lỗi hiện cùng lúc với
 * lỗi của các ô khác.
 */
export const placeFormSchemaWithLocation = placeFormSchema.safeExtend({
  latitude: latitudeSchema.refine((value) => value !== null, {
    message: 'Cần có vị trí của quán',
  }),
});

/** Giá trị đã qua kiểm định của form địa điểm — nguồn chuẩn cho `PlaceInput` (`./types.ts`). */
export type PlaceFormValues = z.infer<typeof placeFormSchema>;

/** Phần của form mà điều kiện Mục đích cần đọc. */
type PurposeRuleValues = Pick<PlaceFormValues, 'categoryIds' | 'tagIds'>;

/**
 * Thêm điều kiện "phải có Mục đích" vào một schema của form (P8 PLAN-Y8.md); lỗi đặt tại `tagIds`.
 *
 * Điều kiện nằm ở cấp cả form vì cần cả nhóm lẫn lựa chọn. Zod bình thường bỏ qua điều kiện cấp form
 * khi có ô sai; tuỳ chọn `when` cho nó chạy hễ đã chọn nhóm, nên lỗi hiện cùng lúc với lỗi của các ô
 * khác. Chưa chọn nhóm thì chỉ báo thiếu nhóm.
 *
 * @param isMissing - Còn thiếu Mục đích hay không, theo nhóm và lựa chọn đang có trong form.
 */
export function withPurposeRule(
  schema: z.ZodType<PlaceFormValues, PlaceFormValues>,
  isMissing: (values: PurposeRuleValues) => boolean,
  message: string,
): z.ZodType<PlaceFormValues, PlaceFormValues> {
  return schema.refine((values) => !isMissing(values), {
    message,
    path: ['tagIds'],
    when: ({ value }) => {
      const categoryIds = (value as Partial<PurposeRuleValues> | undefined)?.categoryIds;
      return Array.isArray(categoryIds) && categoryIds.length > 0;
    },
  });
}
