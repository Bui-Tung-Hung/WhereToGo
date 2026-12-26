import type { Place } from '../places/types';
import { hasRole } from '../roles/permissions';
import type { Role } from '../roles/roleRepository';
import { PROPOSAL_KIND_LABELS, type ProposalSummary } from './types';

/** Nhóm "Góp ý cho quán" ở trang chi tiết hiện gì. */
export type PlaceProposalActions =
  | { kind: 'hidden' }
  | {
      kind: 'available';
      /** Đề xuất sửa đang chờ của mình cho quán này; `null` khi chưa có. */
      pendingEditId: string | null;
      /** Đề xuất xoá đang chờ của mình cho quán này; `null` khi chưa có. */
      pendingDeleteId: string | null;
    };

/**
 * Tính nhóm "Góp ý cho quán" (P6, P7 PLAN-SELFHOST-2C.md): ẩn khi mình sửa thẳng được, quán chưa
 * duyệt hoặc đã xoá; ngược lại kèm đề xuất đang chờ của mình theo từng loại.
 *
 * @param place Quán đang xem.
 * @param canEdit Kết quả `canEditPlace` cho người đang đăng nhập.
 * @param myProposals Mọi đề xuất của người đang đăng nhập.
 */
export function getPlaceProposalActions(
  place: Pick<Place, 'id' | 'reviewStatus' | 'deletedAt'>,
  canEdit: boolean,
  myProposals: readonly ProposalSummary[],
): PlaceProposalActions {
  if (canEdit || place.reviewStatus !== 'approved' || place.deletedAt !== null) {
    return { kind: 'hidden' };
  }
  const pendingIdOf = (kind: ProposalSummary['kind']): string | null =>
    myProposals.find(
      (proposal) =>
        proposal.placeId === place.id && proposal.kind === kind && proposal.status === 'pending',
    )?.id ?? null;
  return {
    kind: 'available',
    pendingEditId: pendingIdOf('edit'),
    pendingDeleteId: pendingIdOf('delete'),
  };
}

/** Trang một đề xuất cho làm gì và hiện gì. */
export interface ProposalDetailState {
  /** Hiện Duyệt / Từ chối. */
  canDecide: boolean;
  /** Bấm được Duyệt (quán chưa xoá). */
  canApprove: boolean;
  /** Hiện Rút đề xuất. */
  canWithdraw: boolean;
  /** Hiện cảnh báo "đề xuất dựa trên bản cũ". */
  isStale: boolean;
  /** Hiện so sánh hiện tại → đề xuất. */
  showDiff: boolean;
}

/** Dữ liệu vào của `getProposalDetailState`. */
export interface ProposalDetailStateInput {
  proposal: ProposalSummary;
  role: Role;
  /** `null` khi chưa biết. */
  currentUserId: string | null;
  /** Số bản mới nhất của quán; `null` khi không đọc được (user thường) hoặc chưa tải xong. */
  latestVersionNo: number | null;
}

/**
 * Tính trạng thái trang một đề xuất (P4 PLAN-SELFHOST-2C.md), khớp quyền của các hàm database.
 */
export function getProposalDetailState(input: ProposalDetailStateInput): ProposalDetailState {
  const { proposal, role, currentUserId, latestVersionNo } = input;
  const isPending = proposal.status === 'pending';
  const isPendingEdit = isPending && proposal.kind === 'edit';
  const canDecide = isPending && hasRole(role, 'manager');
  return {
    canDecide,
    canApprove: canDecide && !proposal.placeDeleted,
    canWithdraw: isPending && proposal.createdBy === currentUserId,
    isStale: isPendingEdit && latestVersionNo !== null && latestVersionNo > proposal.baseVersionNo,
    showDiff: isPendingEdit && proposal.placeName !== null,
  };
}

/**
 * Lúc này hiện nút Duyệt được chưa (P16 PLAN-SELFHOST-2D.md): khi cần so sánh thì phải tải xong nội
 * dung hiện tại của quán và danh sách lựa chọn của bộ lọc, để không ai duyệt mà chưa thấy khác biệt.
 *
 * @param state Kết quả `getProposalDetailState`.
 * @param isDiffReady Đã có đủ dữ liệu để so sánh.
 */
export function canApproveNow(
  state: Pick<ProposalDetailState, 'canApprove' | 'showDiff'>,
  isDiffReady: boolean,
): boolean {
  return state.canApprove && (!state.showDiff || isDiffReady);
}

/**
 * Cụm chỉ một đề xuất trong câu hỏi lại, ví dụ `đề xuất sửa quán "X"`. Người gửi không còn thấy tên
 * quán đã xoá (`placeName` là `null`) thì ghi "của một quán đã bị xoá".
 */
export function describeProposalTarget(
  proposal: Pick<ProposalSummary, 'kind' | 'placeName'>,
): string {
  const kind = PROPOSAL_KIND_LABELS[proposal.kind].toLowerCase();
  return proposal.placeName === null
    ? `đề xuất ${kind} của một quán đã bị xoá`
    : `đề xuất ${kind} quán "${proposal.placeName}"`;
}
