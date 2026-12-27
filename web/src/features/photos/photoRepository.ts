import { supabase } from '../../lib/supabaseClient';
import { unwrap } from '../../lib/supabaseResult';
import type { PhotoRef } from '../places/types';

interface PhotoRow {
  id: string;
  storage_path: string;
  position: number;
  created_at: string;
}

const PHOTO_COLUMNS = 'id, storage_path, position, created_at';

function mapPhotoRow(row: PhotoRow): PhotoRef {
  return {
    id: row.id,
    storagePath: row.storage_path,
    position: row.position,
    createdAt: row.created_at,
  };
}

/** Danh sách ảnh của một địa điểm, sắp theo `position` tăng dần. */
export async function listPhotos(placeId: string): Promise<PhotoRef[]> {
  const rows = await unwrap<PhotoRow[]>(
    supabase
      .from('photos')
      .select(PHOTO_COLUMNS)
      .eq('place_id', placeId)
      .order('position', { ascending: true }),
  );
  return (rows ?? []).map(mapPhotoRow);
}

/**
 * Đường dẫn các file ảnh mồ côi của user đang đăng nhập (RPC
 * `list_orphan_photo_paths`, P33 PLAN-SELFHOST-1.md, P6 PLAN-SELFHOST-2B.md): file trong thư mục
 * của mình, tạo trước đó hơn 1 giờ, không đang dùng (không có dòng `photos`, không nằm trong
 * phiên bản nào của quán, không nằm trong đề xuất sửa đang chờ). Tối đa 100, cũ nhất trước. Gọi bằng
 * `GET` để có hạn chờ như mọi việc đọc (P35 PLAN-Y11.md).
 */
export async function listOrphanPhotoPaths(): Promise<string[]> {
  const paths = await unwrap<string[]>(supabase.rpc('list_orphan_photo_paths', {}, { get: true }));
  return paths ?? [];
}
