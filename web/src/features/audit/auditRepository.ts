import { supabase } from '../../lib/supabaseClient';
import { unwrap } from '../../lib/supabaseResult';

/** Số dòng nhật ký mỗi lần tải (P12 PLAN-SELFHOST-2C.md). */
export const AUDIT_PAGE_SIZE = 50;

/** Một dòng nhật ký để hiện. */
export interface AuditLogEntry {
  id: number;
  createdAt: string;
  actorName: string;
  action: string;
  /** Quán liên quan; `null` khi việc không gắn với quán (đổi vai trò, nhóm, nhãn). */
  placeId: string | null;
  /** Câu tiếng Việt dễ đọc (mục 2.2 PLAN-SELFHOST-2B.md). */
  summary: string;
}

/** Một dòng `audit_log` như PostgREST trả về (chỉ các cột cần). */
export interface AuditRow {
  id: number;
  created_at: string;
  actor_name: string;
  action: string;
  place_id: string | null;
  summary: string;
}

/** Đổi một dòng `audit_log` sang `AuditLogEntry`. */
export function mapAuditRow(row: AuditRow): AuditLogEntry {
  return {
    id: row.id,
    createdAt: row.created_at,
    actorName: row.actor_name,
    action: row.action,
    placeId: row.place_id,
    summary: row.summary,
  };
}

/**
 * Một trang nhật ký, mới nhất trước, `AUDIT_PAGE_SIZE` dòng (P12 PLAN-SELFHOST-2C.md). Chỉ admin
 * đọc được (RLS); người khác nhận danh sách rỗng.
 *
 * @param beforeId Chỉ lấy dòng có `id` nhỏ hơn; `null` cho trang đầu.
 */
export async function listAuditLog(beforeId: number | null): Promise<AuditLogEntry[]> {
  let query = supabase
    .from('audit_log')
    .select('id, created_at, actor_name, action, place_id, summary')
    .order('id', { ascending: false })
    .limit(AUDIT_PAGE_SIZE);
  if (beforeId !== null) {
    query = query.lt('id', beforeId);
  }
  const rows = await unwrap<AuditRow[]>(query);
  return (rows ?? []).map(mapAuditRow);
}
