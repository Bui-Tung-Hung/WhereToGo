import type { Map as MapLibreMap, MapSourceDataEvent, StyleSpecification } from 'maplibre-gl';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AppError } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { fetchMapStyle } from './fetchMapStyle';
import type { MapFraming } from './mapCamera';
import { loadMapLibrary, type MapLibrary } from './mapLibrary';
import { MAP_OPTIONS, NAVIGATION_OPTIONS } from './mapOptions';
import type { MapTheme } from './mapStyle';

/**
 * `ready` là đã có hình trên bản đồ. `failed` là trạng thái cuối: muốn thử lại thì dựng lại component.
 */
export type MapStatus = 'loading' | 'ready' | 'failed';

/** Bản đồ đã tạo, kèm thư viện đã tạo ra nó (cần để tạo ghim). */
export interface OpenedMap {
  map: MapLibreMap;
  library: MapLibrary;
}

export interface MapInstanceOptions {
  /** Phần tử chứa bản đồ; phải có mặt từ lần vẽ đầu tiên. */
  containerRef: RefObject<HTMLElement | null>;
  theme: MapTheme;
  /** Khung nhìn lúc tạo bản đồ; chỉ đọc ở lần vẽ đầu. */
  initialFraming: MapFraming;
  /** Người dùng đang nhìn thấy trang: hai bộ đếm giờ chỉ chạy lúc này. */
  isActive: boolean;
}

/** Quá mức này mà bản đồ chưa có hình thì coi là không mở được (P19, P33 PLAN-Y4.md). */
const LOAD_TIMEOUT_MS = 15_000;

/** Máy thu hồi bộ nhớ đồ hoạ mà quá mức này chưa trả lại thì coi là hỏng (P19). */
const CONTEXT_LOST_TIMEOUT_MS = 3_000;

function createMap(
  library: MapLibrary,
  container: HTMLElement,
  style: StyleSpecification,
  { bounds, options }: MapFraming,
): MapLibreMap {
  const map = new library.Map({
    ...MAP_OPTIONS,
    container,
    style,
    bounds,
    fitBoundsOptions: options,
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new library.NavigationControl(NAVIGATION_OPTIONS), 'top-right');
  return map;
}

/**
 * Gọi `onShown` một lần khi mảnh bản đồ đầu tiên về tới (P33). Không dùng sự kiện `load` của thư viện:
 * nó vẫn phát khi mọi mảnh đều hỏng và bản đồ trống trơn.
 */
function onFirstTile(map: MapLibreMap, onShown: () => void): void {
  function check({ source, tile }: MapSourceDataEvent): void {
    const hasArrived = (tile as { state: string } | undefined)?.state === 'loaded';
    if (source.type === 'vector' && hasArrived) {
      map.off('sourcedata', check);
      onShown();
    }
  }
  map.on('sourcedata', check);
}

/**
 * Giữ một bản đồ MapLibre theo vòng đời của component: tạo, đổi sáng/tối tại chỗ, phát hiện hỏng và
 * gỡ bỏ (P3, P19 PLAN-Y4.md). Không ghi toạ độ vào log.
 */
export function useMapInstance({
  containerRef,
  theme,
  initialFraming,
  isActive,
}: MapInstanceOptions): { opened: OpenedMap | null; status: MapStatus } {
  const [initial] = useState({ theme, framing: initialFraming });
  const [opened, setOpened] = useState<OpenedMap | null>(null);
  const [status, setStatus] = useState<MapStatus>('loading');
  const [isContextLost, setIsContextLost] = useState(false);
  const shownThemeRef = useRef(theme);
  const hasFailed = status === 'failed';

  const fail = useCallback((reason: string): void => {
    logger.warn('map_failed', { reason });
    setOpened(null);
    setStatus('failed');
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || hasFailed) {
      return undefined;
    }
    const target = container;
    const controller = new AbortController();
    let map: MapLibreMap | null = null;

    async function open(): Promise<void> {
      const [library, style] = await Promise.all([
        loadMapLibrary(),
        fetchMapStyle(initial.theme, controller.signal),
      ]);
      if (controller.signal.aborted) {
        return;
      }
      map = createMap(library, target, style, initial.framing);
      onFirstTile(map, () => setStatus('ready'));
      map.on('webglcontextlost', () => setIsContextLost(true));
      map.on('webglcontextrestored', () => setIsContextLost(false));
      shownThemeRef.current = initial.theme;
      setOpened({ map, library });
    }

    open().catch((error: unknown) => {
      if (!controller.signal.aborted) {
        fail(error instanceof AppError ? error.code : 'open_failed');
      }
    });
    return () => {
      controller.abort();
      map?.remove();
    };
  }, [containerRef, initial, hasFailed, fail]);

  useEffect(() => {
    if (!isActive || hasFailed || (status === 'ready' && !isContextLost)) {
      return undefined;
    }
    const [reason, limit] =
      status === 'loading'
        ? (['load_timeout', LOAD_TIMEOUT_MS] as const)
        : (['context_lost', CONTEXT_LOST_TIMEOUT_MS] as const);
    const timer = setTimeout(() => fail(reason), limit);
    return () => clearTimeout(timer);
  }, [isActive, hasFailed, status, isContextLost, fail]);

  useEffect(() => {
    if (!opened || shownThemeRef.current === theme) {
      return undefined;
    }
    const controller = new AbortController();
    fetchMapStyle(theme, controller.signal)
      .then((style) => {
        if (!controller.signal.aborted) {
          opened.map.setStyle(style);
          shownThemeRef.current = theme;
        }
      })
      .catch(() => {
        // Đổi không được (thường là mất mạng) thì giữ màu cũ, bản đồ vẫn dùng được (P3).
        if (!controller.signal.aborted) {
          logger.warn('map_theme_unchanged');
        }
      });
    return () => controller.abort();
  }, [opened, theme]);

  return { opened, status };
}
