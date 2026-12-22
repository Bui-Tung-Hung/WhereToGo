import type { PlacePayload } from '../places/placePayload';

/** Loại đề xuất (P10 PLAN-SELFHOST-2B.md). */
export type ProposalKind = 'edit' | 'delete';

/** Trạng thái đề xuất. */
export type ProposalStatus = 'pending' | 'approved' | 'rejected' | 'withdrawn';

/** Một đề xuất, không kèm nội dung (danh sách). */
export interface ProposalSummary {
  id: string;
  placeId: string;
  /** Tên quán; `null` khi không còn thấy quán (RLS ẩn quán đã xoá với user). */
  placeName: string | null;
  /** Quán đã xoá hoặc không còn thấy. */
  placeDeleted: boolean;
  kind: ProposalKind;
  status: ProposalStatus;
  /** Ghi chú / lý do của người gửi. */
  note: string | null;
  /** Số phiên bản của quán lúc gửi. */
  baseVersionNo: number;
  /** Người gửi (luôn có: cột DB `not null`). */
  createdBy: string;
  createdAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  /** Lý do từ chối. */
  decisionNote: string | null;
}

/** Một đề xuất kèm nội dung (`payload` chỉ có ở đề xuất sửa). */
export interface ProposalDetail extends ProposalSummary {
  payload: PlacePayload | null;
}

/** Nhãn loại đề xuất. */
export const PROPOSAL_KIND_LABELS: Record<ProposalKind, string> = {
  edit: 'Sửa',
  delete: 'Xoá',
};
