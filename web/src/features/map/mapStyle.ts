import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  StyleSpecification,
  SymbolLayerSpecification,
} from 'maplibre-gl';

/** Bản đồ sáng hay tối, theo chế độ của máy (P3 PLAN-Y4.md). */
export type MapTheme = 'light' | 'dark';

/** Một vòng khép kín các điểm [kinh độ, vĩ độ]. */
type Ring = [number, number][];

const HOANG_SA_AREA: Ring = [
  [110.8, 15.4],
  [113.2, 15.4],
  [113.2, 17.5],
  [110.8, 17.5],
  [110.8, 15.4],
];

/** Cạnh phía đông nam lượn theo bờ để không lẹm vào Palawan và Sabah. */
const TRUONG_SA_AREA: Ring = [
  [111, 6.5],
  [113.5, 6.5],
  [116.3, 8.3],
  [117, 9.5],
  [117.5, 12.2],
  [111, 12.2],
  [111, 6.5],
];

/** Vùng quần đảo Hoàng Sa và Trường Sa, nơi app tự ghi tên thay cho dữ liệu gốc (P5). */
export const ARCHIPELAGO_AREAS = {
  type: 'MultiPolygon' as const,
  coordinates: [[HOANG_SA_AREA], [TRUONG_SA_AREA]],
};

/** Tên hai quần đảo và chỗ đặt nhãn. */
export const ARCHIPELAGO_LABELS: readonly { text: string; position: [number, number] }[] = [
  { text: 'Quần đảo Hoàng Sa\n(Việt Nam)', position: [112, 16.5] },
  { text: 'Quần đảo Trường Sa\n(Việt Nam)', position: [114, 9.8] },
];

const ARCHIPELAGO_LAYER_ID = 'wtg-archipelagos';

/** Loại chỗ ăn uống có sẵn của bản đồ, bỏ đi để không lẫn với ghim của app (P4). */
const FOOD_POI_CLASSES = [
  'restaurant',
  'fast_food',
  'cafe',
  'bar',
  'beer',
  'ice_cream',
  'bakery',
  'food_court',
];

/** Quán nước và tiệm bánh mà dữ liệu gốc xếp chung vào loại `shop`; chỉ `subclass` mới phân biệt được. */
const FOOD_SHOP_SUBCLASSES = ['coffee', 'tea', 'beverages', 'pastry'];

/** Màu chữ của app theo chế độ; kiểu tối gốc quá mờ nên mọi chữ tên dùng màu này. */
const TEXT_COLORS: Record<MapTheme, { text: string; halo: string }> = {
  light: { text: '#44403c', halo: '#ffffff' },
  dark: { text: '#a8a29e', halo: '#0c0a09' },
};

const VIETNAMESE_NAME: ExpressionSpecification = ['coalesce', ['get', 'name:vi'], ['get', 'name']];
const OUTSIDE_ARCHIPELAGOS: ExpressionSpecification = ['!', ['within', ARCHIPELAGO_AREAS]];
const NOT_MARITIME: ExpressionSpecification = ['!=', ['get', 'maritime'], 1];
const NOT_FOOD_POI: ExpressionSpecification = [
  '!',
  [
    'any',
    ['in', ['get', 'class'], ['literal', FOOD_POI_CLASSES]],
    ['in', ['get', 'subclass'], ['literal', FOOD_SHOP_SUBCLASSES]],
  ],
];

/** Lớp chữ có ghi tên địa danh, khác với lớp chỉ ghi số hiệu đường. */
function showsName(layer: SymbolLayerSpecification): boolean {
  return JSON.stringify(layer.layout?.['text-field'] ?? null).includes('name');
}

/**
 * Lớp vẽ tuyến tàu, phà (P35). Trong đó có các tuyến nối đảo Hải Nam với Hoàng Sa, Trường Sa, vẽ nét
 * đứt nên trông như đường ranh.
 */
function isFerryLayer(layer: LayerSpecification): boolean {
  return (
    'source-layer' in layer &&
    layer['source-layer'] === 'transportation' &&
    JSON.stringify(layer.filter ?? null).includes('"ferry"')
  );
}

/** Các điều kiện app thêm vào một lớp của kiểu gốc. */
function extraConditions(layer: LayerSpecification): ExpressionSpecification[] {
  const sourceLayer = 'source-layer' in layer ? layer['source-layer'] : undefined;
  const conditions: ExpressionSpecification[] = [];
  if (sourceLayer === 'boundary') {
    conditions.push(NOT_MARITIME);
  }
  if (sourceLayer === 'poi') {
    conditions.push(NOT_FOOD_POI);
  }
  if (layer.type === 'symbol' || sourceLayer === 'boundary') {
    conditions.push(OUTSIDE_ARCHIPELAGOS);
  }
  return conditions;
}

function addConditions<T extends LayerSpecification>(layer: T): T {
  const conditions = extraConditions(layer);
  if (conditions.length === 0) {
    return layer;
  }
  const current = 'filter' in layer && layer.filter ? [layer.filter] : [];
  return { ...layer, filter: ['all', ...current, ...conditions] as FilterSpecification };
}

function adaptLayer(layer: LayerSpecification, theme: MapTheme): LayerSpecification {
  const filtered = addConditions(layer);
  if (filtered.type !== 'symbol' || !showsName(filtered)) {
    return filtered;
  }
  const { text, halo } = TEXT_COLORS.dark;
  return {
    ...filtered,
    layout: { ...filtered.layout, 'text-field': VIETNAMESE_NAME },
    paint:
      theme === 'dark'
        ? { ...filtered.paint, 'text-color': text, 'text-halo-color': halo }
        : filtered.paint,
  };
}

/** Lớp nhãn hai quần đảo: hiện ở mọi mức thu phóng, không nhường chỗ cho nhãn khác. */
function archipelagoLayer(theme: MapTheme): SymbolLayerSpecification {
  const { text, halo } = TEXT_COLORS[theme];
  return {
    id: ARCHIPELAGO_LAYER_ID,
    type: 'symbol',
    source: ARCHIPELAGO_LAYER_ID,
    layout: {
      'text-field': ['get', 'text'],
      'text-font': ['Noto Sans Regular'],
      'text-size': 12,
      'text-allow-overlap': true,
      'text-ignore-placement': true,
    },
    paint: { 'text-color': text, 'text-halo-color': halo, 'text-halo-width': 1 },
  };
}

/**
 * Chỉnh kiểu bản đồ của OpenFreeMap cho app (P3–P5 PLAN-Y4.md): tên tiếng Việt trước, bỏ chỗ ăn uống
 * có sẵn, chữ kiểu tối sáng hơn, và ghi đúng tên hai quần đảo Hoàng Sa, Trường Sa thay cho chữ và
 * đường biên của dữ liệu gốc. Bỏ cả tuyến tàu, phà (P35).
 *
 * @param style - Kiểu gốc; không bị sửa.
 * @param theme - Chế độ sáng hay tối của kiểu đó.
 */
export function adaptMapStyle(style: StyleSpecification, theme: MapTheme): StyleSpecification {
  return {
    ...style,
    sources: {
      ...style.sources,
      [ARCHIPELAGO_LAYER_ID]: {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: ARCHIPELAGO_LABELS.map(({ text, position }) => ({
            type: 'Feature',
            properties: { text },
            geometry: { type: 'Point', coordinates: position },
          })),
        },
      },
    },
    layers: [
      ...style.layers
        .filter((layer) => !isFerryLayer(layer))
        .map((layer) => adaptLayer(layer, theme)),
      archipelagoLayer(theme),
    ],
  };
}
