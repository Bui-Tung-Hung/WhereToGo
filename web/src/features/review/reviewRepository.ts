import { supabase } from '../../lib/supabaseClient';
import { assertNoError } from '../../lib/supabaseResult';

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
