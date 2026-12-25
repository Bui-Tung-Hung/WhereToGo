import { ApiError, NetworkError } from '../../lib/errors';
import { toAddressResults, type AddressResult } from './photonResponse';

const PHOTON_URL = 'https://photon.komoot.io/api/';

/** Khung bao Việt Nam: tây, nam, đông, bắc. */
const VIETNAM_BOUNDS = '102,8,112.5,23.5';

/** Xin dư so với số hiển thị, vì các kết quả trùng nhãn sẽ bị bỏ. */
const REQUEST_LIMIT = '10';

const TIMEOUT_MS = 8_000;

/**
 * Tìm địa chỉ ở Việt Nam bằng dịch vụ Photon (dữ liệu OpenStreetMap). Chỉ gửi chữ người dùng gõ,
 * không gửi vị trí của họ (P17, P28 PLAN-Y2.md).
 *
 * @param query - Chữ cần tìm.
 * @param fetchImpl - Thay `fetch` bằng bản giả trong test.
 * @throws {NetworkError} Mất mạng, hoặc chờ quá 8 giây.
 * @throws {ApiError} Dịch vụ trả lỗi, ví dụ 429 khi gọi quá nhiều.
 * @throws {AppError} Câu trả lời sai định dạng.
 */
export async function searchAddress(
  query: string,
  fetchImpl: typeof fetch = fetch,
): Promise<AddressResult[]> {
  // Thiếu `lang=default` thì trình duyệt tiếng Việt nhận tên tiếng Anh.
  const params = new URLSearchParams({
    q: query,
    limit: REQUEST_LIMIT,
    bbox: VIETNAM_BOUNDS,
    lang: 'default',
  });

  let response: Response;
  let json: unknown;
  try {
    response = await fetchImpl(`${PHOTON_URL}?${params.toString()}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    json = response.ok ? await response.json() : null;
  } catch (cause) {
    throw new NetworkError(cause);
  }
  if (!response.ok) {
    throw new ApiError(response.status, 'address_search_failed');
  }
  return toAddressResults(json);
}
