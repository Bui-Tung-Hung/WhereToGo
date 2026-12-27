import { InvalidMapsLinkError } from '../../lib/errors';

/** Kết quả phân tích một link Google Maps. */
export interface ParsedMapsLink {
  name?: string;
  /** Địa chỉ (hiện chỉ có ở link chỉ đường, lấy từ `daddr`). */
  address?: string;
  latitude?: number;
  longitude?: number;
  placeRef?: string;
  url: string;
}

/**
 * Host Google được nhận (P1 PLAN-SELFHOST-2E.md). Là danh sách cố định, không dùng mẫu: mẫu kiểu
 * `google.<đuôi bất kỳ>` nhận cả tên miền của người khác, ví dụ `google.abc.xyz`.
 */
const GOOGLE_MAPS_HOSTS = new Set([
  'google.com',
  'www.google.com',
  'maps.google.com',
  'google.com.vn',
  'www.google.com.vn',
  'maps.google.com.vn',
]);

/**
 * Ký tự link thật không có, còn trình duyệt tự bỏ hoặc đổi: khoảng trắng, dấu `\` và ký tự điều
 * khiển (ký tự ẩn U+0000–U+001F, U+007F; Y3, P28 PLAN-Y1-Y3.md).
 */
const FORBIDDEN_URL_CHARS_PATTERN = /[\u0000-\u001f\u007f\s\\]/;

/** `lat,lng` (khoảng trắng tuỳ ý sau dấu phẩy). */
const LAT_LNG_PATTERN = /^(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)$/;

/** Toạ độ nằm ngay trong path: `/maps/search/<lat>,<lng>` hoặc `/maps/place/<lat>,<lng>`. */
const PATH_LAT_LNG_PATTERN =
  /\/maps\/(?:search|place)\/(-?\d{1,3}(?:\.\d+)?),[+\s]*(-?\d{1,3}(?:\.\d+)?)(?:[/?#]|$)/;

/** Query cho biết trang gốc của host Google (không có path `/maps`) là link bản đồ. */
const MAPS_QUERY_KEYS = ['q', 'query', 'cid', 'll', 'ftid', 'daddr'];

/** Tag protobuf trong tham số `geocode`: 0x15 = vĩ độ, 0x1d = kinh độ (int32 LE, ×1e6). */
const GEOCODE_LAT_TAG = 0x15;
const GEOCODE_LNG_TAG = 0x1d;
/** Tag 64-bit (ftid/cid) trong `geocode`, được bỏ qua. */
const GEOCODE_FIXED64_TAGS = new Set([0x29, 0x31]);

/** Mã `0x…:0x…` trong phần `data=` của path. */
const HEX_REF_PATTERN = /!1s(0x[0-9a-f]+:0x[0-9a-f]+)/gi;
/** Ghim không phải quán: nửa sau của mã bằng 0. */
const EMPTY_REF_PATTERN = /:0x0+$/i;

function tryParseUrl(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

function isValidLatLng(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/** Đọc chuỗi "vĩ độ, kinh độ", ví dụ "10.77253, 106.69804"; không đúng dạng thì trả `null`. */
export function parseLatLngPair(value: string): { latitude: number; longitude: number } | null {
  const match = value.trim().match(LAT_LNG_PATTERN);
  if (!match) {
    return null;
  }
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  return isValidLatLng(latitude, longitude) ? { latitude, longitude } : null;
}

/** `true` nếu path là `/maps` hoặc nằm trong `/maps/` (không tính `/mapsfoo`). */
function isMapsPath(pathname: string): boolean {
  return pathname === '/maps' || pathname.startsWith('/maps/');
}

/** `true` nếu là link rút gọn (`maps.app.goo.gl`, hoặc `goo.gl` với path `/maps`). */
export function isShortMapsLink(url: string): boolean {
  const parsed = tryParseUrl(url);
  if (!parsed || parsed.protocol !== 'https:') {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'maps.app.goo.gl') {
    return true;
  }
  if (host === 'goo.gl') {
    return isMapsPath(parsed.pathname);
  }
  return false;
}

/**
 * `true` nếu là link Google Maps đầy đủ hoặc link rút gọn phân tích được (P1–P3
 * PLAN-SELFHOST-2E.md). Link đầy đủ phải có path `/maps`, hoặc là trang gốc kèm một khoá trong
 * `MAPS_QUERY_KEYS`; nhờ vậy `www.google.com/url?q=<trang khác>` bị loại.
 *
 * Luật này phải khớp hàm `is_google_maps_url` của database (migration `20261223000200`): sửa một
 * bên thì sửa cả bên kia.
 */
export function isSupportedMapsUrl(url: string): boolean {
  if (FORBIDDEN_URL_CHARS_PATTERN.test(url)) {
    return false;
  }
  const parsed = tryParseUrl(url);
  if (!parsed || parsed.protocol !== 'https:') {
    return false;
  }
  if (isShortMapsLink(url)) {
    return true;
  }
  if (!GOOGLE_MAPS_HOSTS.has(parsed.hostname.toLowerCase())) {
    return false;
  }
  if (isMapsPath(parsed.pathname)) {
    return true;
  }
  return parsed.pathname === '/' && MAPS_QUERY_KEYS.some((key) => parsed.searchParams.has(key));
}

/** Đoạn path ngay sau `/place/`, đổi `+` thành khoảng trắng rồi decode. */
function extractNameFromPath(pathname: string): string | undefined {
  const match = pathname.match(/\/place\/([^/]+)/);
  const segment = match?.[1];
  if (!segment) {
    return undefined;
  }
  try {
    const name = decodeURIComponent(segment.replace(/\+/g, ' '));
    // `/maps/place/<lat>,<lng>` là một ghim toạ độ, không phải tên địa điểm.
    return parseLatLngPair(name) ? undefined : name;
  } catch {
    return undefined;
  }
}

/**
 * Tách chuỗi dạng "tên, địa chỉ" tại dấu phẩy đầu tiên. Bỏ qua khi chuỗi rỗng
 * hoặc chỉ là toạ độ.
 */
function splitNameAndAddress(text: string | null | undefined): { name?: string; address?: string } {
  const value = text?.trim();
  if (!value || parseLatLngPair(value)) {
    return {};
  }
  const commaIndex = value.indexOf(',');
  if (commaIndex === -1) {
    return { name: value };
  }
  const name = value.slice(0, commaIndex).trim();
  const address = value.slice(commaIndex + 1).trim();
  return { name: name || undefined, address: address || undefined };
}

/** Query `query` hoặc `q` đầu tiên có giá trị không phải là một cặp toạ độ. */
function extractQueryText(url: URL): string | undefined {
  for (const key of ['query', 'q']) {
    const value = url.searchParams.get(key);
    if (value && !parseLatLngPair(value)) {
      return value;
    }
  }
  return undefined;
}

/**
 * Tên và địa chỉ, theo thứ tự ưu tiên:
 * 1. path `/place/<tên>` (loại link này không có địa chỉ);
 * 2. query `query`/`q` — link "Chia sẻ" từ trang địa điểm có dạng "tên, địa chỉ";
 * 3. `daddr` — nơi đến của link chỉ đường, cũng dạng "tên, địa chỉ".
 */
function extractNameAndAddress(url: URL): { name?: string; address?: string } {
  const pathName = extractNameFromPath(url.pathname);
  if (pathName) {
    return { name: pathName };
  }
  const queryText = extractQueryText(url);
  if (queryText) {
    return splitNameAndAddress(queryText);
  }
  return splitNameAndAddress(url.searchParams.get('daddr'));
}

/**
 * Toạ độ nơi đến giấu trong tham số `geocode` của link chỉ đường (định dạng
 * nội bộ của Google, không có tài liệu): lấy đoạn CUỐI (nơi đến; đoạn đầu là
 * điểm xuất phát = vị trí của người chia sẻ), giải base64 rồi đọc tag protobuf
 * 0x15/0x1d. Sai định dạng → `null` (bỏ qua toạ độ, không ném lỗi).
 */
function decodeGeocodeDestination(url: URL): { latitude: number; longitude: number } | null {
  const geocode = url.searchParams.get('geocode');
  if (!geocode) {
    return null;
  }
  const lastSegment = geocode.split(';').pop();
  if (!lastSegment) {
    return null;
  }

  let bytes: Uint8Array;
  try {
    // URLSearchParams đổi `+` thành khoảng trắng; trả lại `+` cho base64.
    const binary = atob(lastSegment.replace(/ /g, '+'));
    bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }

  const view = new DataView(bytes.buffer);
  let latitude: number | undefined;
  let longitude: number | undefined;
  let offset = 0;
  while (offset < bytes.length) {
    const tag = bytes[offset];
    offset += 1;
    if (tag === GEOCODE_LAT_TAG || tag === GEOCODE_LNG_TAG) {
      if (offset + 4 > bytes.length) {
        break;
      }
      const value = view.getInt32(offset, true) / 1e6;
      if (tag === GEOCODE_LAT_TAG) {
        latitude = value;
      } else {
        longitude = value;
      }
      offset += 4;
    } else if (tag !== undefined && GEOCODE_FIXED64_TAGS.has(tag)) {
      offset += 8;
    } else {
      break;
    }
  }

  if (latitude === undefined || longitude === undefined || !isValidLatLng(latitude, longitude)) {
    return null;
  }
  return { latitude, longitude };
}

/**
 * Toạ độ theo thứ tự ưu tiên: `!3d..!4d..`, rồi `@lat,lng`, rồi toạ độ trong
 * path `/maps/search|place/<lat>,<lng>`, rồi query `q`/`query`/`ll`, rồi nơi
 * đến trong `geocode`. KHÔNG dùng `saddr` (điểm xuất phát = vị trí người chia sẻ).
 */
function extractCoordinates(url: URL): { latitude: number; longitude: number } | null {
  const dataPatternMatch = url.href.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (dataPatternMatch) {
    const latitude = Number(dataPatternMatch[1]);
    const longitude = Number(dataPatternMatch[2]);
    if (isValidLatLng(latitude, longitude)) {
      return { latitude, longitude };
    }
  }

  const atMatch = url.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const latitude = Number(atMatch[1]);
    const longitude = Number(atMatch[2]);
    if (isValidLatLng(latitude, longitude)) {
      return { latitude, longitude };
    }
  }

  let decodedPath: string | null = null;
  try {
    decodedPath = decodeURIComponent(url.pathname);
  } catch {
    decodedPath = null;
  }
  const pathMatch = decodedPath?.match(PATH_LAT_LNG_PATTERN);
  if (pathMatch) {
    const latitude = Number(pathMatch[1]);
    const longitude = Number(pathMatch[2]);
    if (isValidLatLng(latitude, longitude)) {
      return { latitude, longitude };
    }
  }

  for (const key of ['q', 'query', 'll']) {
    const value = url.searchParams.get(key);
    if (value) {
      const parsed = parseLatLngPair(value);
      if (parsed) {
        return parsed;
      }
    }
  }

  return decodeGeocodeDestination(url);
}

/**
 * Mã địa điểm Google (placeRef), theo thứ tự ưu tiên: ftid (`!1s..` hoặc
 * query `ftid`), rồi `query_place_id`/`place_id`, rồi `cid` (dạng `cid:<số>`).
 */
function extractPlaceRef(url: URL): string | undefined {
  const ftidFromPath = url.href.match(/!1s(0x[0-9a-fA-F]+:0x[0-9a-fA-F]+)/);
  if (ftidFromPath) {
    return ftidFromPath[1];
  }
  const ftidFromQuery = url.searchParams.get('ftid');
  if (ftidFromQuery) {
    return ftidFromQuery;
  }

  const queryPlaceId = url.searchParams.get('query_place_id') ?? url.searchParams.get('place_id');
  if (queryPlaceId) {
    return queryPlaceId;
  }
  for (const key of ['q', 'query']) {
    const value = url.searchParams.get(key);
    if (value?.startsWith('place_id:')) {
      return value.slice('place_id:'.length);
    }
  }

  const cid = url.searchParams.get('cid');
  if (cid) {
    return `cid:${cid}`;
  }

  return undefined;
}

/** Các mã `0x…:0x…` khác nhau có trong link (`!1s…` và query `ftid`). */
function findHexRefs(url: URL): Set<string> {
  const refs = Array.from(url.href.matchAll(HEX_REF_PATTERN), (match) => match[1] ?? '');
  const ftid = url.searchParams.get('ftid');
  return new Set((ftid ? [...refs, ftid] : refs).map((ref) => ref.toLowerCase()));
}

/**
 * Mã Google của quán mà một link đã lưu trỏ tới (P16, P21 PLAN-Y11.md).
 *
 * @returns `null` khi link trống, sai, không có mã, hoặc không chắc mã nào là của quán: link chỉ đường
 *   (`/maps/dir/`) và link có hai mã khác nhau có thể bắt đầu bằng mã của nơi xuất phát. Mã rỗng
 *   `0x0:0x0` của một ghim không phải quán cũng là `null`.
 */
export function placeRefFromLink(url: string | null): string | null {
  const parsed = url ? tryParseUrl(url) : null;
  if (!parsed || parsed.pathname.startsWith('/maps/dir/') || findHexRefs(parsed).size > 1) {
    return null;
  }
  const ref = extractPlaceRef(parsed);
  return ref && !EMPTY_REF_PATTERN.test(ref) ? ref : null;
}

/**
 * Phân tích một link Google Maps đầy đủ (không phải link rút gọn) thành
 * tên, toạ độ và mã địa điểm.
 *
 * @throws {InvalidMapsLinkError} `needs_resolve` nếu là link rút gọn (cần
 *   `POST /api/maps/resolve` trước — xem `mapsLinkService.ts`), hoặc lỗi
 *   mặc định nếu link không được hỗ trợ.
 */
export function parseGoogleMapsUrl(url: string): ParsedMapsLink {
  if (isShortMapsLink(url)) {
    throw new InvalidMapsLinkError('needs_resolve');
  }
  if (!isSupportedMapsUrl(url)) {
    throw new InvalidMapsLinkError();
  }

  const parsed = tryParseUrl(url);
  if (!parsed) {
    throw new InvalidMapsLinkError();
  }

  const coordinates = extractCoordinates(parsed);
  const { name, address } = extractNameAndAddress(parsed);

  return {
    name,
    address,
    latitude: coordinates?.latitude,
    longitude: coordinates?.longitude,
    placeRef: extractPlaceRef(parsed),
    url,
  };
}
