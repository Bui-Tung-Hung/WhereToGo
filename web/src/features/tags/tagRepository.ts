import { assertOnline } from '../../lib/onlineGuard';
import { supabase } from '../../lib/supabaseClient';
import { assertNoError, unwrap } from '../../lib/supabaseResult';

/**
 * Một nhãn (thẻ phân loại) trong bộ nhãn chung của cả app. Ai đăng nhập cũng đọc được; chỉ
 * admin tạo, sửa, xoá (P13 PLAN-SELFHOST-2A.md).
 */
export interface Tag {
  id: string;
  name: string;
  createdAt: string;
}

interface TagRow {
  id: string;
  name: string;
  created_at: string;
}

const TAG_COLUMNS = 'id, name, created_at';

function mapTagRow(row: TagRow): Tag {
  return { id: row.id, name: row.name, createdAt: row.created_at };
}

/** Danh sách nhãn chung, sắp theo tên (collation mặc định của Postgres). */
export async function listTags(): Promise<Tag[]> {
  const rows = await unwrap<TagRow[]>(supabase.from('tags').select(TAG_COLUMNS).order('name'));
  return (rows ?? []).map(mapTagRow);
}

/**
 * Tạo một nhãn chung mới (RLS chỉ cho admin).
 *
 * @param name - Tên nhãn (1–50 ký tự, việc kiểm định dạng do nơi gọi đảm nhiệm).
 */
export async function createTag(name: string): Promise<Tag> {
  assertOnline();
  const row = await unwrap<TagRow>(
    supabase.from('tags').insert({ name }).select(TAG_COLUMNS).single(),
  );
  return mapTagRow(row);
}

/** Đổi tên một nhãn đã có (RLS chỉ cho admin). */
export async function renameTag(id: string, name: string): Promise<Tag> {
  assertOnline();
  const row = await unwrap<TagRow>(
    supabase.from('tags').update({ name }).eq('id', id).select(TAG_COLUMNS).single(),
  );
  return mapTagRow(row);
}

/** Xoá một nhãn (RLS chỉ cho admin; `on delete cascade` của `place_tags` tự gỡ nhãn khỏi mọi địa điểm). */
export async function deleteTag(id: string): Promise<void> {
  assertOnline();
  await assertNoError(supabase.from('tags').delete().eq('id', id));
}
