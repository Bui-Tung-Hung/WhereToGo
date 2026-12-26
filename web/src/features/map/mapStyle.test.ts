import type { StyleSpecification, SymbolLayerSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { adaptMapStyle, ARCHIPELAGO_AREAS, ARCHIPELAGO_LABELS } from './mapStyle';

const OUTSIDE_ARCHIPELAGOS = ['!', ['within', ARCHIPELAGO_AREAS]];
const CITY_FILTER = ['==', ['get', 'class'], 'city'];

/** Kiểu bản đồ rút gọn, giữ dạng thật của các lớp mà app chỉnh. */
function makeStyle(): StyleSpecification {
  return {
    version: 8,
    glyphs: 'https://example.test/{fontstack}/{range}.pbf',
    sources: { tiles: { type: 'vector', url: 'https://example.test/planet' } },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#fff' } },
      {
        id: 'label_city',
        type: 'symbol',
        source: 'tiles',
        'source-layer': 'place',
        filter: ['==', ['get', 'class'], 'city'],
        layout: { 'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name']] },
        paint: { 'text-color': '#000', 'text-halo-color': '#fff' },
      },
      {
        id: 'highway_shield',
        type: 'symbol',
        source: 'tiles',
        'source-layer': 'transportation_name',
        layout: { 'text-field': ['to-string', ['get', 'ref']] },
        paint: { 'text-color': '#111' },
      },
      {
        id: 'poi',
        type: 'symbol',
        source: 'tiles',
        'source-layer': 'poi',
        layout: { 'text-field': ['get', 'name'] },
      },
      {
        id: 'boundary_2',
        type: 'line',
        source: 'tiles',
        'source-layer': 'boundary',
        filter: ['==', ['get', 'admin_level'], 2],
      },
      {
        id: 'ferry',
        type: 'line',
        source: 'tiles',
        'source-layer': 'transportation',
        filter: ['match', ['get', 'class'], ['ferry'], true, false],
      },
      {
        id: 'railway',
        type: 'line',
        source: 'tiles',
        'source-layer': 'transportation',
        filter: ['all', ['==', 'class', 'rail']],
      },
    ],
  };
}

function layerOf(style: StyleSpecification, id: string): SymbolLayerSpecification {
  const layer = style.layers.find((item) => item.id === id);
  if (!layer) {
    throw new Error(`Không có lớp ${id}`);
  }
  return layer as SymbolLayerSpecification;
}

/** Điểm có nằm trong một vòng không (đếm số lần tia ngang cắt cạnh). */
function isInsideRing(ring: readonly [number, number][], [x, y]: [number, number]): boolean {
  let isInside = false;
  ring.forEach(([x1, y1], index) => {
    const [x2, y2] = ring[(index + 1) % ring.length] ?? [x1, y1];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) {
      isInside = !isInside;
    }
  });
  return isInside;
}

function isInArchipelagos(point: [number, number]): boolean {
  return ARCHIPELAGO_AREAS.coordinates.some(([ring]) => ring && isInsideRing(ring, point));
}

describe('adaptMapStyle', () => {
  it('M1. lớp ghi tên thì ưu tiên tên tiếng Việt, lớp số hiệu đường giữ nguyên', () => {
    const style = adaptMapStyle(makeStyle(), 'light');
    expect(layerOf(style, 'label_city').layout?.['text-field']).toEqual([
      'coalesce',
      ['get', 'name:vi'],
      ['get', 'name'],
    ]);
    expect(layerOf(style, 'highway_shield').layout?.['text-field']).toEqual([
      'to-string',
      ['get', 'ref'],
    ]);
  });

  it('M2. mọi lớp chữ gốc không hiện trong vùng hai quần đảo và giữ điều kiện cũ', () => {
    const style = adaptMapStyle(makeStyle(), 'light');
    expect(layerOf(style, 'label_city').filter).toEqual(['all', CITY_FILTER, OUTSIDE_ARCHIPELAGOS]);
    expect(layerOf(style, 'highway_shield').filter).toEqual(['all', OUTSIDE_ARCHIPELAGOS]);
  });

  it('M3. bỏ đường biên trên biển và trong vùng hai quần đảo', () => {
    expect(layerOf(adaptMapStyle(makeStyle(), 'dark'), 'boundary_2').filter).toEqual([
      'all',
      ['==', ['get', 'admin_level'], 2],
      ['!=', ['get', 'maritime'], 1],
      OUTSIDE_ARCHIPELAGOS,
    ]);
  });

  it('M4. có nhãn hai quần đảo của Việt Nam ở mọi mức thu phóng', () => {
    expect(ARCHIPELAGO_LABELS.map(({ text }) => text)).toEqual([
      'Quần đảo Hoàng Sa\n(Việt Nam)',
      'Quần đảo Trường Sa\n(Việt Nam)',
    ]);
    expect(ARCHIPELAGO_LABELS.every(({ position }) => isInArchipelagos(position))).toBe(true);

    for (const theme of ['light', 'dark'] as const) {
      const style = adaptMapStyle(makeStyle(), theme);
      const layer = style.layers.at(-1) as SymbolLayerSpecification;
      expect(layer.minzoom).toBeUndefined();
      expect(layer.maxzoom).toBeUndefined();
      expect(layer.filter).toBeUndefined();
      expect(layer.layout?.['text-allow-overlap']).toBe(true);
      expect(JSON.stringify(style.sources[layer.source])).toContain('Hoàng Sa');
      expect(JSON.stringify(style.sources[layer.source])).toContain('Trường Sa');
    }
  });

  it('M5. bỏ chỗ ăn uống có sẵn của bản đồ', () => {
    const filter = JSON.stringify(layerOf(adaptMapStyle(makeStyle(), 'light'), 'poi').filter);
    for (const food of ['restaurant', 'cafe', 'fast_food', 'bar', 'coffee', 'tea']) {
      expect(filter).toContain(`"${food}"`);
    }
  });

  it('M6. kiểu tối làm sáng chữ tên, kiểu sáng giữ màu gốc', () => {
    expect(layerOf(adaptMapStyle(makeStyle(), 'dark'), 'label_city').paint).toEqual({
      'text-color': '#a8a29e',
      'text-halo-color': '#0c0a09',
    });
    expect(layerOf(adaptMapStyle(makeStyle(), 'light'), 'label_city').paint).toEqual({
      'text-color': '#000',
      'text-halo-color': '#fff',
    });
  });

  it('M7. không sửa kiểu gốc truyền vào', () => {
    const style = makeStyle();
    adaptMapStyle(style, 'dark');
    expect(style).toEqual(makeStyle());
  });

  it('M9. bỏ tuyến tàu, phà, giữ nguyên các đường khác', () => {
    const style = adaptMapStyle(makeStyle(), 'light');
    expect(style.layers.some(({ id }) => id === 'ferry')).toBe(false);
    expect(layerOf(style, 'railway')).toEqual(layerOf(makeStyle(), 'railway'));
  });
});

describe('ARCHIPELAGO_AREAS', () => {
  it.each<[string, [number, number]]>([
    ['Phú Lâm', [112.34, 16.83]],
    ['Trường Sa Lớn', [111.92, 8.64]],
    ['Song Tử Tây', [114.33, 11.43]],
  ])('M8. %s nằm trong vùng', (_name, point) => {
    expect(isInArchipelagos(point)).toBe(true);
  });

  it.each<[string, [number, number]]>([
    ['Phú Quý', [108.94, 10.53]],
    ['Côn Đảo', [106.6, 8.69]],
    ['Puerto Princesa', [118.74, 9.74]],
    ['Kota Kinabalu', [116.07, 5.98]],
  ])('M8. %s nằm ngoài vùng', (_name, point) => {
    expect(isInArchipelagos(point)).toBe(false);
  });
});
