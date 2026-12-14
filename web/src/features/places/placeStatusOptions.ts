import type { PlaceStatus } from './types';

/** Các lựa chọn trạng thái trong form địa điểm và sheet "Sửa đánh giá", theo thứ tự hiển thị. */
export const PLACE_STATUS_OPTIONS: { value: PlaceStatus; label: string }[] = [
  { value: 'interested', label: 'Hứng thú' },
  { value: 'not_visited', label: 'Chưa đi' },
  { value: 'visited', label: 'Đã đi' },
];
