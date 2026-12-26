import { assertOnline } from '../../lib/onlineGuard';
import { supabase } from '../../lib/supabaseClient';
import { assertNoError, unwrap } from '../../lib/supabaseResult';
import { groupByFacet, type FacetId } from './facets';
import type { TagInput } from './tagSchema';

/**
 * Một lựa chọn của bộ lọc (nhãn cũ — P1 PLAN-Y8.md), dùng chung cho cả app. Ai đăng nhập cũng đọc
 * được; chỉ admin thêm, sửa, xoá.
 */
export interface Tag {
  id: string;
  name: string;
  facet: FacetId;
  /** Thứ tự trong tầng, từ nhỏ tới lớn. */
  position: number;
  /** Các nhóm được hiện lựa chọn này. */
  categoryIds: string[];
  createdAt: string;
}

interface TagRow {
  id: string;
  name: string;
  facet: FacetId;
  position: number;
  created_at: string;
  tag_categories: { category_id: string }[];
}

const TAG_COLUMNS = 'id, name, facet, position, created_at, tag_categories(category_id)';

function mapTagRow(row: TagRow): Tag {
  return {
    id: row.id,
    name: row.name,
    facet: row.facet,
    position: row.position,
    categoryIds: row.tag_categories.map((link) => link.category_id),
    createdAt: row.created_at,
  };
}

/** Mọi lựa chọn, xếp theo thứ tự tầng của app, rồi thứ tự trong tầng, rồi tên. */
export async function listTags(): Promise<Tag[]> {
  const rows = await unwrap<TagRow[]>(
    supabase.from('tags').select(TAG_COLUMNS).order('position').order('name'),
  );
  return groupByFacet((rows ?? []).map(mapTagRow)).flatMap((group) => group.tags);
}

/**
 * Thêm hoặc sửa một lựa chọn cùng các nhóm được hiện, qua hàm database `save_tag` (mục 2.1
 * PLAN-Y8.md). Lựa chọn mới, hoặc vừa đổi tầng, đứng cuối tầng của nó.
 *
 * @param id - Id lựa chọn cần sửa; `null` là thêm mới.
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {ApiError} Khi hàm database báo lỗi.
 */
export async function saveTag(id: string | null, input: TagInput): Promise<void> {
  assertOnline();
  await assertNoError(
    supabase.rpc('save_tag', {
      p_tag_id: id,
      p_name: input.name,
      p_facet: input.facet,
      p_category_ids: input.categoryIds,
    }),
  );
}

/**
 * Xoá một lựa chọn (RLS chỉ cho admin; `on delete cascade` tự gỡ nó khỏi mọi địa điểm và nhóm).
 * Nơi gọi phải chặn trước trường hợp có địa điểm chỉ có đúng Mục đích này (P6 PLAN-Y8.md).
 *
 * @throws {OfflineError} Khi đang offline (D13).
 */
export async function deleteTag(id: string): Promise<void> {
  assertOnline();
  await assertNoError(supabase.from('tags').delete().eq('id', id));
}
