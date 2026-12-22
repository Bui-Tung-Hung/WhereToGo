import { supabase } from '../../lib/supabaseClient';
import { assertNoError, unwrap } from '../../lib/supabaseResult';
import { parsePlacePayload } from '../places/placePayload';
import type { PlaceVersionDetail, PlaceVersionSummary, VersionReason } from './types';

/** Một dòng `place_versions` như PostgREST trả về (tên cột DB), không kèm ảnh chụp. */
export interface VersionRow {
  id: string;
  place_id: string;
  version_no: number;
  reason: VersionReason;
  proposal_id: string | null;
  restored_from: string | null;
  created_by: string | null;
  created_at: string;
}

/** Một dòng `place_versions` kèm ảnh chụp. */
export interface VersionDetailRow extends VersionRow {
  snapshot: unknown;
}

const VERSION_COLUMNS =
  'id, place_id, version_no, reason, proposal_id, restored_from, created_by, created_at';
const VERSION_DETAIL_COLUMNS = `${VERSION_COLUMNS}, snapshot`;

/** Đổi một dòng `place_versions` sang `PlaceVersionSummary`. */
export function mapVersionRow(row: VersionRow): PlaceVersionSummary {
  return {
    id: row.id,
    placeId: row.place_id,
    versionNo: row.version_no,
    reason: row.reason,
    proposalId: row.proposal_id,
    restoredFrom: row.restored_from,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

/**
 * Đổi một dòng `place_versions` kèm ảnh chụp sang `PlaceVersionDetail`.
 *
 * @throws {ValidationError} Khi ảnh chụp không đọc được (`parsePlacePayload`).
 */
export function mapVersionDetailRow(row: VersionDetailRow): PlaceVersionDetail {
  return { ...mapVersionRow(row), snapshot: parsePlacePayload(row.snapshot) };
}

/**
 * Các phiên bản của một quán, mới nhất trước (P9 PLAN-SELFHOST-2C.md). Chỉ manager/admin đọc
 * được (RLS); người khác nhận danh sách rỗng.
 */
export async function listPlaceVersions(placeId: string): Promise<PlaceVersionSummary[]> {
  const rows = await unwrap<VersionRow[]>(
    supabase
      .from('place_versions')
      .select(VERSION_COLUMNS)
      .eq('place_id', placeId)
      .order('version_no', { ascending: false }),
  );
  return (rows ?? []).map(mapVersionRow);
}

/**
 * Một phiên bản kèm ảnh chụp.
 *
 * @throws {ApiError} Khi không tìm thấy hoặc không đủ quyền đọc.
 * @throws {ValidationError} Khi ảnh chụp không đọc được.
 */
export async function getPlaceVersion(versionId: string): Promise<PlaceVersionDetail> {
  const row = await unwrap<VersionDetailRow>(
    supabase.from('place_versions').select(VERSION_DETAIL_COLUMNS).eq('id', versionId).single(),
  );
  return mapVersionDetailRow(row);
}

/**
 * Khôi phục quán về một phiên bản (RPC `restore_place_version`, P9 PLAN-SELFHOST-2C.md): tạo
 * phiên bản mới lý do `restore`. Chỉ manager/admin, quán chưa xoá.
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function restorePlaceVersionRecord(versionId: string): Promise<void> {
  await assertNoError(supabase.rpc('restore_place_version', { p_version_id: versionId }));
}
