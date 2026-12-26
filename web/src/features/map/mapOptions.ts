import type { MapOptions, NavigationControlOptions } from 'maplibre-gl';

/**
 * Tuỳ chọn chung khi tạo bản đồ (P6, P7 PLAN-Y4.md): không xoay, không nghiêng, dòng ghi nguồn thu gọn
 * được, chữ của các nút bằng tiếng Việt.
 */
export const MAP_OPTIONS = {
  dragRotate: false,
  pitchWithRotate: false,
  touchPitch: false,
  maxPitch: 0,
  attributionControl: { compact: true },
  locale: {
    'Map.Title': 'Bản đồ',
    'NavigationControl.ZoomIn': 'Phóng to',
    'NavigationControl.ZoomOut': 'Thu nhỏ',
    'AttributionControl.ToggleAttribution': 'Hiện hoặc ẩn nguồn bản đồ',
  },
} satisfies Partial<MapOptions>;

/** Chỉ có nút + và −, không có la bàn vì bản đồ không xoay. */
export const NAVIGATION_OPTIONS: NavigationControlOptions = { showCompass: false };
