import { useEffect, useState } from 'react';
import { logger } from '../../lib/logger';
import { parseProvinces, type Province } from './provinceIndex';

/** Lần tải đang chạy hoặc đã xong, dùng chung cho cả app để chỉ đọc dữ liệu một lần. */
let provincesPromise: Promise<Province[]> | null = null;

/**
 * Tải ranh giới tỉnh/thành. Dữ liệu nằm ở một file riêng (được lưu để dùng offline) và chỉ tải khi
 * cần. Lỗi thì ghi log, trả mảng rỗng, và lần gọi sau thử lại.
 */
function loadProvinces(): Promise<Province[]> {
  provincesPromise ??= import('./provinces.generated.json?raw')
    .then((module) => parseProvinces(module.default))
    .catch((error: unknown) => {
      logger.warn('provinces_load_failed', {
        message: error instanceof Error ? error.message : String(error),
      });
      provincesPromise = null;
      return [];
    });
  return provincesPromise;
}

/**
 * 63 tỉnh/thành trước 01/07/2025, tính ngay trên máy (P7, P17 PLAN-Y2.md).
 *
 * @param enabled - `false` thì chưa tải (chưa màn hình nào cần tới tỉnh/thành).
 * @returns `null` khi chưa tải xong; mảng rỗng khi tải lỗi.
 */
export function useProvinces(enabled: boolean): readonly Province[] | null {
  const [provinces, setProvinces] = useState<readonly Province[] | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let active = true;
    void loadProvinces().then((loaded) => {
      if (active) {
        setProvinces(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, [enabled]);

  return provinces;
}
