import { assertOnline } from '../../lib/onlineGuard';
import { withUploadedPhotos, type PhotoUploadFailure } from '../photos/photoService';
import { buildPlacePayload, keptPayloadPhotos } from '../places/placePayload';
import { getPlace } from '../places/placeRepository';
import type { PhotoUploadProgress } from '../places/placeService';
import type { PhotoRef, PlaceInput } from '../places/types';
import {
  approveProposalRecord,
  rejectProposalRecord,
  submitDeleteProposalRecord,
  submitEditProposalRecord,
  withdrawProposalRecord,
} from './proposalRepository';

/** Kết quả của một lần gửi đề xuất sửa. */
export interface SubmitProposalResult {
  proposalId: string;
  /** Ảnh không thêm được (D23); đề xuất vẫn được gửi. */
  photoErrors: PhotoUploadFailure[];
}

/**
 * Gửi đề xuất sửa một quán (P6 PLAN-SELFHOST-2C.md): đọc lại ảnh hiện có từ server → bỏ các ảnh
 * bị gỡ → tải ảnh mới vào thư mục của mình → gọi `submit_edit_proposal` với đủ trạng thái (P3
 * PLAN-SELFHOST-2B.md). Hàm lỗi thì xoá ngay các file vừa tải. KHÔNG ghi phần riêng (trạng thái,
 * sao, ghi chú).
 *
 * @param note Ghi chú cho quản lý (tối đa 1000 ký tự); `null` khi không có.
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function submitEditProposal(
  placeId: string,
  input: PlaceInput,
  newPhotos: readonly File[],
  removedPhotos: readonly PhotoRef[],
  note: string | null,
  onProgress?: PhotoUploadProgress,
): Promise<SubmitProposalResult> {
  assertOnline();
  const current = await getPlace(placeId);
  const { result, photoErrors } = await withUploadedPhotos(
    placeId,
    keptPayloadPhotos(current.photos, removedPhotos),
    newPhotos,
    onProgress,
    (allPhotos) => submitEditProposalRecord(placeId, buildPlacePayload(input, allPhotos), note),
  );
  return { proposalId: result, photoErrors };
}

/**
 * Gửi đề xuất xoá một quán (P7 PLAN-SELFHOST-2C.md).
 *
 * @param note Lý do (tối đa 1000 ký tự); `null` khi không có.
 * @returns Id đề xuất mới.
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function submitDeleteProposal(placeId: string, note: string | null): Promise<string> {
  assertOnline();
  return submitDeleteProposalRecord(placeId, note);
}

/** Một việc xử lý đề xuất: duyệt, từ chối (kèm lý do), hoặc rút. */
export type ProposalDecision =
  { kind: 'approve' } | { kind: 'reject'; note: string | null } | { kind: 'withdraw' };

/**
 * Xử lý một đề xuất đang chờ (P4 PLAN-SELFHOST-2C.md). Database kiểm quyền:
 * - duyệt, từ chối: manager/admin (duyệt cần quán chưa xoá);
 * - rút: người gửi.
 *
 * @throws {OfflineError} Khi đang offline (D13).
 * @throws {ApiError} Khi hàm database báo lỗi (mã lỗi P14 PLAN-SELFHOST-2B.md).
 */
export async function runProposalDecision(
  proposalId: string,
  decision: ProposalDecision,
): Promise<void> {
  assertOnline();
  switch (decision.kind) {
    case 'approve':
      await approveProposalRecord(proposalId);
      return;
    case 'reject':
      await rejectProposalRecord(proposalId, decision.note);
      return;
    case 'withdraw':
      await withdrawProposalRecord(proposalId);
      return;
  }
}
