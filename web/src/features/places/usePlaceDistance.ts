import { formatDistance, haversineMeters } from '../../shared/geo/distance';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import type { Place } from './types';

/**
 * Chuỗi khoảng cách từ vị trí thật của người dùng tới địa điểm (ví dụ "3,4 km"), dùng cho dòng
 * "Cách bạn …". Không theo nơi đã chọn ở thanh khu vực (P26 PLAN-Y2.md).
 *
 * @param place - Địa điểm (chỉ cần toạ độ); `null` thì trả `null`.
 * @returns `null` khi chưa có vị trí hoặc địa điểm chưa có toạ độ.
 */
export function usePlaceDistance(
  place: Pick<Place, 'latitude' | 'longitude'> | null,
): string | null {
  const { position } = usePlaceScope();
  if (!position || !place || place.latitude === null || place.longitude === null) {
    return null;
  }
  return formatDistance(
    haversineMeters(position, { latitude: place.latitude, longitude: place.longitude }),
  );
}
