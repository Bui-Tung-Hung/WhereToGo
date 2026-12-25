import { normalizeVi } from '../../shared/text/viNormalize';

/** Mã bưu chính Việt Nam ở cuối một đoạn, ví dụ "Hồ Chí Minh 700000". */
const TRAILING_POSTCODE_PATTERN = /\s*\b\d{5,6}$/;

const COUNTRY_NAMES = new Set(['viet nam', 'vietnam']);

/**
 * Rút gọn địa chỉ để tìm trên bản đồ: chỉ giữ đoạn đầu (số nhà, đường) và đoạn cuối (tỉnh/thành).
 * Tên phường, quận trong địa chỉ cũ làm dịch vụ tìm ra sai đường (mục 2.2 PLAN-Y2.md).
 *
 * @param address - Địa chỉ ngăn bằng dấu phẩy, như Google Maps ghi.
 * @returns Ví dụ "260 Đ. Pasteur, Hồ Chí Minh". Chỉ có một đoạn thì giữ nguyên đoạn đó.
 */
export function simplifyAddress(address: string): string {
  const [street = '', ...areas] = address
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '' && !COUNTRY_NAMES.has(normalizeVi(part)));
  const region = areas
    .map((area) => area.replace(TRAILING_POSTCODE_PATTERN, ''))
    .filter((area) => area !== '')
    .at(-1);
  return region === undefined ? street : `${street}, ${region}`;
}
