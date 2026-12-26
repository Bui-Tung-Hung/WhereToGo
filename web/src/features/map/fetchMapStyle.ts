import type { StyleSpecification } from 'maplibre-gl';
import { AppError } from '../../lib/errors';
import { adaptMapStyle, type MapTheme } from './mapStyle';

/** Kiểu bản đồ của OpenFreeMap theo chế độ sáng, tối (P2, P3 PLAN-Y4.md). */
const STYLE_URLS: Record<MapTheme, string> = {
  light: 'https://tiles.openfreemap.org/styles/bright',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};

/**
 * Tải kiểu bản đồ và chỉnh cho app.
 *
 * @throws {AppError} Mã `map_unavailable` khi lỗi mạng, bị huỷ, hoặc máy chủ trả lỗi.
 */
export async function fetchMapStyle(
  theme: MapTheme,
  signal: AbortSignal,
): Promise<StyleSpecification> {
  try {
    const response = await fetch(STYLE_URLS[theme], { signal, credentials: 'omit' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return adaptMapStyle((await response.json()) as StyleSpecification, theme);
  } catch (cause) {
    throw new AppError('map_unavailable', 'Map style unavailable', cause);
  }
}
