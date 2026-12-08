/** Kích thước ảnh thu nhỏ (cạnh dài tối đa, px). */
export type ThumbnailSize = 400 | 1600;

/** Tên Cache Storage lưu ảnh thu nhỏ, để xem offline và tránh tải lại. */
const CACHE_NAME = 'wtg-thumbnails-v2';

/** Tên cache của phiên bản cũ, chỉ còn để xoá khi dọn cache. */
const LEGACY_CACHE_NAMES = ['wtg-thumbnails-v1'];

/** URL giả dùng làm khoá cache — không có server nào thật ở địa chỉ này. */
function cacheKeyFor(storagePath: string, size: ThumbnailSize): string {
  return `https://thumb.local/${encodeURIComponent(storagePath)}/${size}`;
}

/**
 * Đọc ảnh thu nhỏ đã lưu tạm, hoặc `null` nếu chưa có hoặc Cache Storage
 * không dùng được (lỗi bị nuốt, không ảnh hưởng luồng chính).
 */
export async function getCachedThumbnail(
  storagePath: string,
  size: ThumbnailSize,
): Promise<Blob | null> {
  try {
    const cache = await caches.open(CACHE_NAME);
    const response = await cache.match(cacheKeyFor(storagePath, size));
    return response ? await response.blob() : null;
  } catch {
    return null;
  }
}

/** Lưu một ảnh thu nhỏ vào Cache Storage; bỏ qua lặng lẽ nếu lỗi. */
export async function putThumbnail(
  storagePath: string,
  size: ThumbnailSize,
  blob: Blob,
): Promise<void> {
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(cacheKeyFor(storagePath, size), new Response(blob));
  } catch {
    // Cache Storage không khả dụng (ví dụ duyệt web riêng tư) — bỏ qua.
  }
}

/**
 * Xoá toàn bộ ảnh thu nhỏ đã lưu tạm, gồm cả cache cũ (gọi khi đăng xuất
 * hoặc theo yêu cầu).
 */
export async function clearThumbnails(): Promise<void> {
  for (const name of [CACHE_NAME, ...LEGACY_CACHE_NAMES]) {
    try {
      await caches.delete(name);
    } catch {
      // bỏ qua
    }
  }
}
