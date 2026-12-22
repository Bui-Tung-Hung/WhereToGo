import { supabase } from '../../lib/supabaseClient';
import { assertNoError, unwrap } from '../../lib/supabaseResult';
import { parsePlacePayload, type PlacePayload } from '../places/placePayload';
import type { ProposalDetail, ProposalKind, ProposalStatus, ProposalSummary } from './types';

/**
 * Một dòng `place_proposals` như PostgREST trả về, kèm quán nhúng. Quan hệ many-to-one nên
 * `places` là một object (client không có kiểu DB nên phải ghi đè kiểu bằng `overrideTypes`).
 */
export interface ProposalRow {
  id: string;
  place_id: string;
  kind: ProposalKind;
  status: ProposalStatus;
  note: string | null;
  base_version_no: number;
  created_by: string;
  created_at: string;
  decided_by: string | null;
  decided_at: string | null;
  decision_note: string | null;
  /** `null` khi RLS ẩn quán (quán đã xoá, với user). */
  places: { name: string; deleted_at: string | null } | null;
}

/** Một dòng `place_proposals` kèm nội dung. */
export interface ProposalDetailRow extends ProposalRow {
  payload: unknown;
}

const PROPOSAL_COLUMNS =
  'id, place_id, kind, status, note, base_version_no, created_by, created_at, decided_by, decided_at, decision_note, places(name, deleted_at)';
const PROPOSAL_DETAIL_COLUMNS = `${PROPOSAL_COLUMNS}, payload`;

/** Đổi một dòng `place_proposals` sang `ProposalSummary`. */
export function mapProposalRow(row: ProposalRow): ProposalSummary {
  return {
    id: row.id,
    placeId: row.place_id,
    placeName: row.places?.name ?? null,
    placeDeleted: row.places === null || row.places.deleted_at !== null,
    kind: row.kind,
    status: row.status,
    note: row.note,
    baseVersionNo: row.base_version_no,
    createdBy: row.created_by,
    createdAt: row.created_at,
    decidedBy: row.decided_by,
    decidedAt: row.decided_at,
    decisionNote: row.decision_note,
  };
}

/**
 * Đổi một dòng `place_proposals` kèm nội dung sang `ProposalDetail`.
 *
 * @throws {ValidationError} Khi nội dung không đọc được (`parsePlacePayload`).
 */
export function mapProposalDetailRow(row: ProposalDetailRow): ProposalDetail {
  return {
    ...mapProposalRow(row),
    payload: row.payload === null ? null : parsePlacePayload(row.payload),
  };
}

/** Đề xuất đang chờ của mọi người, cũ nhất trước (hàng chờ duyệt, P3 PLAN-SELFHOST-2C.md). */
export async function listPendingProposals(): Promise<ProposalSummary[]> {
  const rows = await unwrap<ProposalRow[]>(
    supabase
      .from('place_proposals')
      .select(PROPOSAL_COLUMNS)
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .overrideTypes<ProposalRow[], { merge: false }>(),
  );
  return (rows ?? []).map(mapProposalRow);
}

/** Mọi đề xuất của `userId`, mới nhất trước (Đề xuất của tôi, P8 PLAN-SELFHOST-2C.md). */
export async function listMyProposals(userId: string): Promise<ProposalSummary[]> {
  const rows = await unwrap<ProposalRow[]>(
    supabase
      .from('place_proposals')
      .select(PROPOSAL_COLUMNS)
      .eq('created_by', userId)
      .order('created_at', { ascending: false })
      .overrideTypes<ProposalRow[], { merge: false }>(),
  );
  return (rows ?? []).map(mapProposalRow);
}

/**
 * Một đề xuất kèm nội dung. Người gửi và manager/admin đọc được (RLS).
 *
 * @throws {ApiError} Khi không tìm thấy hoặc không đủ quyền đọc.
 * @throws {ValidationError} Khi nội dung không đọc được.
 */
export async function getProposal(id: string): Promise<ProposalDetail> {
  const row = await unwrap<ProposalDetailRow>(
    supabase
      .from('place_proposals')
      .select(PROPOSAL_DETAIL_COLUMNS)
      .eq('id', id)
      .single()
      .overrideTypes<ProposalDetailRow, { merge: false }>(),
  );
  return mapProposalDetailRow(row);
}

/**
 * Gửi đề xuất sửa (RPC `submit_edit_proposal`, P10 PLAN-SELFHOST-2B.md). Ảnh mới trong `payload`
 * phải đã nằm trên Storage, trong thư mục của mình.
 *
 * @returns Id đề xuất mới.
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md; 23505 khi đã có đề
 *   xuất sửa đang chờ cho quán này).
 */
export async function submitEditProposalRecord(
  placeId: string,
  payload: PlacePayload,
  note: string | null,
): Promise<string> {
  return unwrap<string>(
    supabase.rpc('submit_edit_proposal', { p_place_id: placeId, p_payload: payload, p_note: note }),
  );
}

/**
 * Gửi đề xuất xoá (RPC `submit_delete_proposal`, P10 PLAN-SELFHOST-2B.md).
 *
 * @returns Id đề xuất mới.
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md; 23505 khi đã có đề
 *   xuất xoá đang chờ cho quán này).
 */
export async function submitDeleteProposalRecord(
  placeId: string,
  note: string | null,
): Promise<string> {
  return unwrap<string>(
    supabase.rpc('submit_delete_proposal', { p_place_id: placeId, p_note: note }),
  );
}

/**
 * Rút một đề xuất đang chờ (RPC `withdraw_proposal`). Chỉ người gửi.
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function withdrawProposalRecord(id: string): Promise<void> {
  await assertNoError(supabase.rpc('withdraw_proposal', { p_proposal_id: id }));
}

/**
 * Duyệt một đề xuất đang chờ (RPC `approve_proposal`): đề xuất sửa áp nội dung và tạo phiên bản
 * mới; đề xuất xoá thì xoá mềm quán. Chỉ manager/admin, quán chưa xoá.
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function approveProposalRecord(id: string): Promise<void> {
  await assertNoError(supabase.rpc('approve_proposal', { p_proposal_id: id }));
}

/**
 * Từ chối một đề xuất đang chờ (RPC `reject_proposal`), lý do không bắt buộc. Chỉ manager/admin.
 *
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function rejectProposalRecord(id: string, note: string | null): Promise<void> {
  await assertNoError(supabase.rpc('reject_proposal', { p_proposal_id: id, p_note: note }));
}
