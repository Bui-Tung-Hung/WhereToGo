/** Thư viện MapLibre sau khi nạp. */
export type MapLibrary = typeof import('maplibre-gl');

/**
 * Nạp thư viện bản đồ, file chạy nền và CSS của nó. Đây là chỗ duy nhất nạp thư viện lúc chạy; các
 * file khác chỉ `import type`, nên trang chủ không phải đọc thư viện vào bộ nhớ (mục 3.2 PLAN-Y4.md).
 */
export async function loadMapLibrary(): Promise<MapLibrary> {
  const [library, worker] = await Promise.all([
    import('maplibre-gl'),
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
    import('maplibre-gl/dist/maplibre-gl.css'),
  ]);
  library.setWorkerUrl(worker.default);
  return library;
}
