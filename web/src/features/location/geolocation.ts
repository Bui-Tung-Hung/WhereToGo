import { LocationError } from '../../lib/errors';
import type { LatLng } from '../../shared/geo/distance';

export type { LatLng };

/** Toạ độ hiện tại kèm độ chính xác (mét) do trình duyệt báo cáo. */
export type CurrentPosition = LatLng & { accuracy: number };

/** Cách bật lại quyền vị trí trên iPhone khi đã từ chối hẳn. */
export const LOCATION_PERMISSION_STEPS =
  'Vào Cài đặt → Quyền riêng tư & Bảo mật → Dịch vụ định vị → Trang web Safari → Khi dùng để cấp quyền vị trí.';

/**
 * Quyền vị trí hiện tại của trang (Permissions API). Không bao giờ bật hộp xin quyền. Trình duyệt
 * không hỗ trợ API này hoặc lỗi thì trả `'prompt'` (coi như chưa hỏi).
 */
export async function queryLocationPermission(): Promise<PermissionState> {
  try {
    const status = await navigator.permissions?.query({ name: 'geolocation' });
    return status?.state ?? 'prompt';
  } catch {
    return 'prompt';
  }
}

/**
 * `precise`: lấy toạ độ của một quán. `coarse`: chọn quán quanh đây, sai vài trăm mét vẫn được nên
 * đổi lấy nhanh hơn (P16 PLAN-Y2.md).
 */
export type PositionPrecision = 'precise' | 'coarse';

/**
 * Tuỳ chọn định vị theo độ chính xác. `precise`: độ chính xác cao, chờ tối đa 15 giây, nhận vị trí
 * trong bộ nhớ đệm tối đa 60 giây (mục 6.6 PLAN.md). `coarse`: chờ tối đa 10 giây, nhận vị trí cũ
 * tối đa 5 phút (P14 PLAN-Y2.md).
 */
const POSITION_OPTIONS: Record<PositionPrecision, PositionOptions> = {
  precise: { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
  coarse: { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
};

/** Ánh xạ mã lỗi của `GeolocationPositionError` sang `LocationError` của app. */
function mapGeolocationError(error: GeolocationPositionError): LocationError {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return new LocationError('denied', error);
    case error.POSITION_UNAVAILABLE:
      return new LocationError('unavailable', error);
    case error.TIMEOUT:
      return new LocationError('timeout', error);
    default:
      return new LocationError('unavailable', error);
  }
}

/**
 * Lấy vị trí hiện tại của thiết bị qua Geolocation API của trình duyệt.
 *
 * @param precision - Mặc định `'precise'`.
 * @throws {LocationError} `'denied'` (từ chối quyền), `'unavailable'`
 *   (không xác định được vị trí, kể cả khi trình duyệt không hỗ trợ), hoặc
 *   `'timeout'` (hết thời gian chờ).
 */
export function getCurrentPosition(
  precision: PositionPrecision = 'precise',
): Promise<CurrentPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new LocationError('unavailable'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => reject(mapGeolocationError(error)),
      POSITION_OPTIONS[precision],
    );
  });
}
