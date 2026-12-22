import { supabase } from '../../lib/supabaseClient';
import { assertNoError, unwrap } from '../../lib/supabaseResult';

/** Một quán mới chờ duyệt trong hàng chờ (P3 PLAN-SELFHOST-2C.md). */
export interface PendingPlaceSummary {
  id: string;
  name: string;
  /** Người tạo quán. */
  userId: string;
  createdAt: string;
}

/** Một quán đã xoá mềm (P10 PLAN-SELFHOST-2C.md). */
export interface DeletedPlaceSummary {
  id: string;
  name: string;
  deletedAt: string;
  /** `null` khi xoá từ Studio hoặc tài khoản đã bị xoá. */
  deletedBy: string | null;
}

/**
 * Quán chờ duyệt chưa xoá của mọi người, cũ nhất trước (hàng chờ duyệt, P3
 * PLAN-SELFHOST-2C.md). Manager/admin thấy tất cả; người khác chỉ thấy quán của mình (RLS).
 */
export async function listPendingPlaces(): Promise<PendingPlaceSummary[]> {
  const rows = await unwrap<{ id: string; name: string; user_id: string; created_at: string }[]>(
    supabase
      .from('places')
      .select('id, name, user_id, created_at')
      .eq('review_status', 'pending')
      .is('deleted_at', null)
      .order('created_at', { ascending: true }),
  );
  return (rows ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    userId: row.user_id,
    createdAt: row.created_at,
  }));
}

/**
 * Quán đã xoá mềm, mới xoá nhất trước (P10 PLAN-SELFHOST-2C.md). Chỉ manager/admin thấy (RLS);
 * người khác nhận danh sách rỗng.
 */
export async function listDeletedPlaces(): Promise<DeletedPlaceSummary[]> {
  const rows = await unwrap<
    { id: string; name: string; deleted_at: string; deleted_by: string | null }[]
  >(
    supabase
      .from('places')
      .select('id, name, deleted_at, deleted_by')
      .not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false }),
  );
  return (rows ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
  }));
}

/**
 * Duyệt một quán đang chờ duyệt (RPC `approve_place`, P9 PLAN-SELFHOST-2B.md). Chỉ manager/admin.
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function approvePlace(placeId: string): Promise<void> {
  await assertNoError(supabase.rpc('approve_place', { p_place_id: placeId }));
}

/**
 * Từ chối một quán đang chờ duyệt, kèm lý do nếu có (RPC `reject_place`, P9
 * PLAN-SELFHOST-2B.md). Chỉ manager/admin.
 *
 * @param note Lý do từ chối (tối đa 1000 ký tự); `null` khi không có.
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function rejectPlace(placeId: string, note: string | null): Promise<void> {
  await assertNoError(supabase.rpc('reject_place', { p_place_id: placeId, p_note: note }));
}

/**
 * Gửi duyệt lại một quán bị từ chối (RPC `resubmit_place`, P9 PLAN-SELFHOST-2B.md). Chỉ người
 * tạo quán.
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function resubmitPlace(placeId: string): Promise<void> {
  await assertNoError(supabase.rpc('resubmit_place', { p_place_id: placeId }));
}

/**
 * Khôi phục một quán đã xoá mềm (RPC `undelete_place`, P8 PLAN-SELFHOST-2B.md). Chỉ
 * manager/admin.
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function undeletePlace(placeId: string): Promise<void> {
  await assertNoError(supabase.rpc('undelete_place', { p_place_id: placeId }));
}
