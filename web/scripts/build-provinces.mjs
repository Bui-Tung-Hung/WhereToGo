// Builds src/features/provinces/provinces.generated.json: the borders of Vietnam's 63 provinces as
// they were before 1 July 2025 (P7, P10 docs/PLAN-Y2.md). Run by hand from web/ when the data has to
// be rebuilt; it is NOT part of `npm run build`:
//
//   node scripts/build-provinces.mjs
//
// Sources:
// - District borders (2020): geoBoundaries gbOpen VNM ADM2, from OCHA ROAP and the Government of
//   Viet Nam, CC BY 3.0 IGO. The app credits this source on its settings page.
// - Which district belongs to which province: madnh/hanhchinhvn, only read as a lookup table. That
//   repository states no licence, so none of its files are copied here.
//
// Steps: match each district to a province by name, fix the known exceptions, drop tiny islets,
// then let mapshaper simplify the shared borders and merge the districts of each province.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DISTRICTS_URL =
  'https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/VNM/ADM2/geoBoundaries-VNM-ADM2_simplified.geojson';
const LOOKUP_BASE_URL =
  'https://raw.githubusercontent.com/madnh/hanhchinhvn/7ea41908d1889aa83356ebf9f2f3e23d5c3a798e/dist';
const MAPSHAPER = 'mapshaper@0.8.31';
const OUTPUT_PATH = 'src/features/provinces/provinces.generated.json';

const PROVINCE_COUNT = 63;
const MAX_OUTPUT_BYTES = 450 * 1024;
const SIMPLIFY_INTERVAL_METERS = 250;
const MIN_ISLET_KM2 = 1;
const KM_PER_DEGREE = 111.195;
/** How close (degrees) a district's centre must be to a `MISPLACED_DISTRICTS` entry. */
const SAME_PLACE_DEGREES = 0.15;

/** Province names shown differently from the lookup table (P41). */
const DISPLAY_NAMES = { 'Hồ Chí Minh': 'TP. Hồ Chí Minh' };

/** Districts merged or renamed after 2020, so their names are missing from the lookup table. */
const RENAMED_DISTRICTS = {
  hoanhbo: 'Quảng Ninh',
  mdrakdistrict: 'Đắk Lắk',
  phuquy: 'Bình Thuận',
  phuchoa: 'Cao Bằng',
  quanguyen: 'Cao Bằng',
  thongnong: 'Cao Bằng',
  tralinh: 'Cao Bằng',
  taytra: 'Quảng Ngãi',
  tinhgia: 'Thanh Hóa',
};
/** "Quan 1" … "Quan 12": only Ho Chi Minh City numbers its districts. */
const NUMBERED_DISTRICT_PATTERN = /^quan\d+$/;

/** Districts sharing a name with one of another province, which name matching puts in the wrong one. */
const MISPLACED_DISTRICTS = [
  { name: 'Ky Son', longitude: 105.39, latitude: 20.91, province: 'Hoà Bình' },
  { name: 'Tan Thanh', longitude: 107.108, latitude: 10.579, province: 'Bà Rịa - Vũng Tàu' },
  { name: 'Chau Thanh', longitude: 106.489, latitude: 10.455, province: 'Long An' },
];

/** Island districts: the only ones allowed to touch no other district of their province. */
const ISLAND_DISTRICTS = new Set([
  'Bach Long Vi',
  'Co To',
  'Con Co',
  'Con Dao',
  'Hoang Sa',
  'Kien Hai',
  'Ly Son',
  'Phu Quoc',
  'Phu Quy',
  'Truong Sa',
]);

/** Downloads and parses a JSON file. */
async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed (${response.status}): ${url}`);
  }
  return response.json();
}

/** Lowercase name without accents, spaces or punctuation. */
function toAsciiKey(name) {
  return name
    .toLowerCase()
    .replaceAll('đ', 'd')
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '');
}

/** Same as {@link toAsciiKey}, also without a leading "Quận", "Huyện", "Thị xã" or "Thành phố". */
function toDistrictKey(name) {
  const withoutType = name
    .toLowerCase()
    .replaceAll('đ', 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^(quan|huyen|thi xa|thanh pho) (?=[a-z])/, '');
  return toAsciiKey(withoutType);
}

/** The polygons of a GeoJSON Polygon or MultiPolygon. */
function polygonsOf(geometry) {
  return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
}

/** Approximate area (km²) of a polygon's outer ring. */
function outerAreaKm2(polygon) {
  const ring = polygon[0];
  const cosLatitude = Math.cos((ring[0][1] * Math.PI) / 180);
  let doubled = 0;
  for (let i = 1; i < ring.length; i += 1) {
    doubled += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
  }
  return (Math.abs(doubled) / 2) * KM_PER_DEGREE * KM_PER_DEGREE * cosLatitude;
}

/** Average vertex of a district's largest polygon. */
function centreOf(feature) {
  const ring = polygonsOf(feature.geometry).reduce((a, b) =>
    outerAreaKm2(b) > outerAreaKm2(a) ? b : a,
  )[0];
  return {
    longitude: ring.reduce((sum, vertex) => sum + vertex[0], 0) / ring.length,
    latitude: ring.reduce((sum, vertex) => sum + vertex[1], 0) / ring.length,
  };
}

/** For each district index: a map from neighbouring district index to number of shared vertices. */
function findNeighbours(districts) {
  const owners = new Map();
  districts.forEach((district, index) => {
    for (const vertex of polygonsOf(district.geometry).flat(2)) {
      const key = vertex.join(',');
      owners.set(key, (owners.get(key) ?? new Set()).add(index));
    }
  });
  const neighbours = districts.map(() => new Map());
  for (const sharing of owners.values()) {
    for (const a of sharing) {
      for (const b of sharing) {
        if (a !== b) {
          neighbours[a].set(b, (neighbours[a].get(b) ?? 0) + 1);
        }
      }
    }
  }
  return neighbours;
}

/** Province code of a district whose name alone settles it, or the candidate codes otherwise. */
function matchByName(district, provinceCodesByKey, codeByProvinceName) {
  const name = district.properties.shapeName;
  const centre = centreOf(district);
  const misplaced = MISPLACED_DISTRICTS.find(
    (entry) =>
      entry.name === name &&
      Math.hypot(entry.longitude - centre.longitude, entry.latitude - centre.latitude) <
        SAME_PLACE_DEGREES,
  );
  const fixedProvince =
    misplaced?.province ??
    RENAMED_DISTRICTS[toAsciiKey(name)] ??
    (NUMBERED_DISTRICT_PATTERN.test(toAsciiKey(name)) ? 'Hồ Chí Minh' : undefined);
  if (fixedProvince !== undefined) {
    return [codeByProvinceName.get(fixedProvince)];
  }
  return [...(provinceCodesByKey.get(toDistrictKey(name)) ?? [])];
}

/** Province code of every district; throws when any district cannot be placed with confidence. */
function assignProvinces(districts, lookupDistricts, codeByProvinceName) {
  const provinceCodesByKey = new Map();
  for (const { name, parent_code: code } of lookupDistricts) {
    const key = toDistrictKey(name);
    provinceCodesByKey.set(key, (provinceCodesByKey.get(key) ?? new Set()).add(code));
  }
  const neighbours = findNeighbours(districts);
  const assigned = districts.map(() => undefined);
  let ambiguous = [];
  districts.forEach((district, index) => {
    const codes = matchByName(district, provinceCodesByKey, codeByProvinceName);
    if (codes.length === 0 || codes[0] === undefined) {
      throw new Error(`No province for district "${district.properties.shapeName}"`);
    }
    if (codes.length === 1) {
      assigned[index] = codes[0];
    } else {
      ambiguous.push({ index, codes });
    }
  });

  // Same name in several provinces: take the candidate sharing the longest border so far.
  while (ambiguous.length > 0) {
    const undecided = ambiguous.filter(({ index, codes }) => {
      const shared = new Map();
      for (const [other, vertexCount] of neighbours[index]) {
        if (codes.includes(assigned[other])) {
          shared.set(assigned[other], (shared.get(assigned[other]) ?? 0) + vertexCount);
        }
      }
      assigned[index] = [...shared].sort((a, b) => b[1] - a[1])[0]?.[0];
      return assigned[index] === undefined;
    });
    if (undecided.length === ambiguous.length) {
      const names = undecided.map(({ index }) => districts[index].properties.shapeName);
      throw new Error(`Ambiguous districts: ${names.join(', ')}`);
    }
    ambiguous = undecided;
  }

  const isolated = districts.filter(
    (district, index) =>
      !ISLAND_DISTRICTS.has(district.properties.shapeName) &&
      ![...neighbours[index].keys()].some((other) => assigned[other] === assigned[index]),
  );
  if (isolated.length > 0) {
    const names = isolated.map((district) => district.properties.shapeName);
    throw new Error(`Districts far from their province: ${names.join(', ')}`);
  }
  if (new Set(assigned).size !== PROVINCE_COUNT) {
    throw new Error(`Expected ${PROVINCE_COUNT} provinces, got ${new Set(assigned).size}`);
  }
  return assigned;
}

/** Drops islets under {@link MIN_ISLET_KM2}, always keeping the district's largest polygon. */
function dropIslets(geometry) {
  const polygons = polygonsOf(geometry);
  const largestArea = Math.max(...polygons.map(outerAreaKm2));
  return {
    type: 'MultiPolygon',
    coordinates: polygons.filter((polygon) => {
      const area = outerAreaKm2(polygon);
      return area === largestArea || area >= MIN_ISLET_KM2;
    }),
  };
}

/**
 * Simplifies borders and merges districts by province with mapshaper. Simplifying comes first so
 * `keep-shapes` protects every district's largest polygon, small islands included.
 */
function mergeWithMapshaper(collection) {
  const directory = mkdtempSync(join(tmpdir(), 'wtg-provinces-'));
  try {
    writeFileSync(join(directory, 'districts.json'), JSON.stringify(collection));
    const isWindows = process.platform === 'win32';
    const command = [
      `npx --yes ${MAPSHAPER} districts.json`,
      `-simplify dp interval=${SIMPLIFY_INTERVAL_METERS} keep-shapes`,
      '-dissolve code',
      '-o provinces.json format=geojson precision=0.001',
    ].join(' ');
    const result = spawnSync(isWindows ? 'cmd.exe' : 'sh', [isWindows ? '/c' : '-c', command], {
      cwd: directory,
      stdio: 'inherit',
      windowsVerbatimArguments: isWindows,
    });
    if (result.status !== 0) {
      throw new Error(`mapshaper exited with status ${result.status}`);
    }
    return JSON.parse(readFileSync(join(directory, 'provinces.json'), 'utf8')).features;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

const [districtCollection, lookupDistricts, lookupProvinces] = await Promise.all([
  fetchJson(DISTRICTS_URL),
  fetchJson(`${LOOKUP_BASE_URL}/quan_huyen.json`),
  fetchJson(`${LOOKUP_BASE_URL}/tinh_tp.json`),
]);
const districts = districtCollection.features;
const provinces = Object.values(lookupProvinces);
const codeByProvinceName = new Map(provinces.map(({ name, code }) => [name, code]));
const nameByCode = new Map(provinces.map(({ name, code }) => [code, DISPLAY_NAMES[name] ?? name]));
console.log(`Loaded ${districts.length} districts and ${provinces.length} provinces.`);

const provinceCodes = assignProvinces(
  districts,
  Object.values(lookupDistricts),
  codeByProvinceName,
);
const merged = mergeWithMapshaper({
  type: 'FeatureCollection',
  features: districts.map((district, index) => ({
    type: 'Feature',
    properties: { code: provinceCodes[index] },
    geometry: dropIslets(district.geometry),
  })),
});
if (merged.length !== PROVINCE_COUNT) {
  throw new Error(`Expected ${PROVINCE_COUNT} merged provinces, got ${merged.length}`);
}

const lines = merged
  .map(({ properties: { code }, geometry }) => ({
    code,
    name: nameByCode.get(code),
    rings: polygonsOf(geometry).flat(1),
  }))
  .sort((a, b) => a.code.localeCompare(b.code))
  .map((province) => JSON.stringify(province));
writeFileSync(OUTPUT_PATH, `[\n${lines.join(',\n')}\n]\n`);

const bytes = statSync(OUTPUT_PATH).size;
console.log(`Wrote ${merged.length} provinces, ${Math.round(bytes / 1024)} KB: ${OUTPUT_PATH}`);
if (bytes > MAX_OUTPUT_BYTES) {
  throw new Error(`Output is larger than ${MAX_OUTPUT_BYTES} bytes`);
}
