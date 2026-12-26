import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import type { LatLng } from '../../shared/geo/distance';

export interface AreaOutlineProps {
  map: MapLibreMap;
  /** Các đỉnh đi một vòng, đỉnh đầu không lặp lại; giữ nguyên tham chiếu giữa các lần vẽ. */
  outline: readonly LatLng[];
}

const SOURCE_ID = 'wtg-area';
const FILL_LAYER_ID = 'wtg-area-fill';
const LINE_LAYER_ID = 'wtg-area-line';

/** Màu nhấn của trang chủ, thấy rõ trên cả bản đồ sáng lẫn tối. */
const AREA_COLOR = '#0071e3';

function toPolygon(outline: readonly LatLng[]): Parameters<GeoJSONSource['setData']>[0] {
  const ring = outline.map(({ latitude, longitude }) => [longitude, latitude]);
  return {
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: [[...ring, ...ring.slice(0, 1)]] },
  };
}

/** Vẽ viền vùng đang xem: nền rất nhạt và một đường viền (P15 PLAN-Y4.md). */
export function AreaOutline({ map, outline }: AreaOutlineProps): null {
  useEffect(() => {
    function draw(): void {
      const data = toPolygon(outline);
      const source = map.getSource<GeoJSONSource>(SOURCE_ID);
      if (source) {
        source.setData(data);
        return;
      }
      map.addSource(SOURCE_ID, { type: 'geojson', data });
      map.addLayer({
        id: FILL_LAYER_ID,
        type: 'fill',
        source: SOURCE_ID,
        paint: { 'fill-color': AREA_COLOR, 'fill-opacity': 0.06 },
      });
      map.addLayer({
        id: LINE_LAYER_ID,
        type: 'line',
        source: SOURCE_ID,
        paint: { 'line-color': AREA_COLOR, 'line-width': 2, 'line-opacity': 0.8 },
      });
    }

    // Đổi sáng/tối hoặc dựng lại sau khi mất bộ nhớ đồ hoạ thì các lớp này mất theo kiểu cũ, nên vẽ
    // lại ở mỗi lần kiểu mới nạp xong. `getStyle()` rỗng nghĩa là kiểu chưa nạp xong.
    map.on('style.load', draw);
    if (map.getStyle()) {
      draw();
    }
    return () => {
      map.off('style.load', draw);
    };
  }, [map, outline]);

  useEffect(
    () => () => {
      for (const layerId of [LINE_LAYER_ID, FILL_LAYER_ID]) {
        if (map.getLayer(layerId)) {
          map.removeLayer(layerId);
        }
      }
      if (map.getSource(SOURCE_ID)) {
        map.removeSource(SOURCE_ID);
      }
    },
    [map],
  );

  return null;
}
