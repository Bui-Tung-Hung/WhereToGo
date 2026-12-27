/** Mã kiểu `0x…:0x…` (ftid): nửa sau là số `cid` viết theo hệ 16. */
const HEX_REF_PATTERN = /^0x[0-9a-f]+:(0x[0-9a-f]+)$/i;
/** Mã kiểu `cid:<số>`. */
const CID_REF_PATTERN = /^cid:(\d+)$/;

/**
 * Số `cid` (hệ 10) của một mã Google, dùng cho link ngắn `maps.google.com/?cid=<số>`. Mã kiểu khác
 * (ví dụ `ChIJ…`) không đổi được → `null`.
 */
export function googleCid(placeRef: string | null): string | null {
  if (!placeRef) {
    return null;
  }
  const hexCid = HEX_REF_PATTERN.exec(placeRef)?.[1];
  if (hexCid) {
    // `cid` là số 64 bit, vượt quá số nguyên chính xác của `Number`.
    return BigInt(hexCid).toString();
  }
  return CID_REF_PATTERN.exec(placeRef)?.[1] ?? null;
}

/** `true` khi hai mã chỉ cùng một quán trên Google, kể cả khi viết theo hai kiểu khác nhau. */
export function isSameGooglePlace(first: string | null, second: string | null): boolean {
  if (!first || !second) {
    return false;
  }
  if (first === second) {
    return true;
  }
  const firstCid = googleCid(first);
  return firstCid !== null && firstCid === googleCid(second);
}
