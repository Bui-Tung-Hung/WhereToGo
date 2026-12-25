import { z } from 'zod';
import { AppError } from '../../lib/errors';
import type { LatLng } from '../../shared/geo/distance';
import { normalizeVi } from '../../shared/text/viNormalize';

/** Số địa chỉ tối đa cho người dùng chọn (P28 PLAN-Y2.md). */
const MAX_RESULTS = 5;

const VIETNAM_COUNTRY_CODE = 'VN';

/** Phần app cần trong câu trả lời GeoJSON của Photon; các trường khác bị bỏ qua. */
const photonResponseSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({
        /** GeoJSON ghi kinh độ trước, vĩ độ sau. */
        coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
      }),
      properties: z.object({
        countrycode: z.string().optional(),
        name: z.string().optional(),
        housenumber: z.string().optional(),
        street: z.string().optional(),
        district: z.string().optional(),
        county: z.string().optional(),
        city: z.string().optional(),
        state: z.string().optional(),
      }),
    }),
  ),
});

type PhotonProperties = z.infer<typeof photonResponseSchema>['features'][number]['properties'];

/** Một địa chỉ tìm được, để người dùng tự chọn. */
export interface AddressResult extends LatLng {
  /** Nhãn đầy đủ, ví dụ "13, Phố Lò Đúc, Hai Bà Trưng, Hà Nội". */
  label: string;
  /** Phần đầu của nhãn, cho chỗ hẹp như thanh khu vực (P29), ví dụ "13, Phố Lò Đúc". */
  shortLabel: string;
}

/** Nối các phần bằng dấu phẩy, bỏ phần trống và phần lặp (không phân biệt hoa thường, dấu). */
function joinDistinct(parts: readonly (string | undefined)[]): string {
  const distinct = new Map<string, string>();
  for (const part of parts) {
    const text = part?.trim();
    if (text && !distinct.has(normalizeVi(text))) {
      distinct.set(normalizeVi(text), text);
    }
  }
  return [...distinct.values()].join(', ');
}

/**
 * Nhãn theo thứ tự: tên, số nhà, đường, phường/xã, thành phố, tỉnh. Phường/xã nằm ở `district`
 * trong thành phố và ở `county` ngoài thành phố.
 */
function buildLabels(properties: PhotonProperties): Pick<AddressResult, 'label' | 'shortLabel'> {
  const { name, housenumber, street, district, county, city, state } = properties;
  const label = joinDistinct([name, housenumber, street, district ?? county, city, state]);
  return { label, shortLabel: name?.trim() || joinDistinct([housenumber, street]) || label };
}

/**
 * Đổi câu trả lời của Photon thành danh sách để chọn: chỉ nhận địa chỉ ở Việt Nam, bỏ kết quả không
 * có tên và kết quả trùng nhãn, tối đa {@link MAX_RESULTS}.
 *
 * @param json - Thân câu trả lời, chưa kiểm.
 * @throws {AppError} `invalid_address_response` khi câu trả lời thiếu trường hoặc sai kiểu.
 */
export function toAddressResults(json: unknown): AddressResult[] {
  const parsed = photonResponseSchema.safeParse(json);
  if (!parsed.success) {
    throw new AppError(
      'invalid_address_response',
      'Unexpected address search response',
      parsed.error,
    );
  }

  const results = new Map<string, AddressResult>();
  for (const { geometry, properties } of parsed.data.features) {
    const [longitude, latitude] = geometry.coordinates;
    const labels = buildLabels(properties);
    if (
      properties.countrycode === VIETNAM_COUNTRY_CODE &&
      labels.label !== '' &&
      !results.has(labels.label)
    ) {
      results.set(labels.label, { ...labels, latitude, longitude });
    }
  }
  return [...results.values()].slice(0, MAX_RESULTS);
}
