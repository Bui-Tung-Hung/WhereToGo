import { supabase } from '../../lib/supabaseClient';
import { assertNoError, unwrap } from '../../lib/supabaseResult';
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

/** Các trường cần để chèn một dòng `photos` mới, sau khi đã tải file lên Storage. */
export interface InsertPhotoInput {
  /** Id dòng ảnh, trùng với tên file trong `storagePath`. */
  id: string;
  placeId: string;
  storagePath: string;
  mimeType: string;
  width?: number;
  height?: number;
  sizeBytes: number;
  position: number;
}

/** Chèn một dòng ảnh mới. */
export async function insertPhoto(input: InsertPhotoInput): Promise<PhotoRef> {
  const row = await unwrap<PhotoRow>(
    supabase
      .from('photos')
      .insert({
        id: input.id,
        place_id: input.placeId,
        storage_path: input.storagePath,
        mime_type: input.mimeType,
        width: input.width ?? null,
        height: input.height ?? null,
        size_bytes: input.sizeBytes,
        position: input.position,
      })
      .select(PHOTO_COLUMNS)
      .single(),
  );
  return mapPhotoRow(row);
}

/**
 * Xoá một dòng `photos`. KHÔNG xoá file trên Storage — nơi gọi
 * (`photoService.removePhoto`) phải xoá file trước.
 */
export async function deletePhotoRow(id: string): Promise<void> {
  await assertNoError(supabase.from('photos').delete().eq('id', id));
}

/**
 * Đường dẫn các file ảnh mồ côi của user đang đăng nhập (RPC
 * `list_orphan_photo_paths`, P33 PLAN-SELFHOST-1.md): file trên Storage tạo
 * trước đó hơn 1 giờ mà không có dòng `photos`. Tối đa 100, cũ nhất trước.
 */
export async function listOrphanPhotoPaths(): Promise<string[]> {
  const paths = await unwrap<string[]>(supabase.rpc('list_orphan_photo_paths'));
  return paths ?? [];
}
