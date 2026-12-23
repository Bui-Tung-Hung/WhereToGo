import { describe, expect, it } from 'vitest';
import {
  canApproveNow,
  describeProposalTarget,
  getPlaceProposalActions,
  getProposalDetailState,
} from './proposalState';
import type { ProposalSummary } from './types';

const PLACE = { id: 'place-1', reviewStatus: 'approved' as const, deletedAt: null };

function makeProposal(overrides: Partial<ProposalSummary> = {}): ProposalSummary {
  return {
    id: 'proposal-1',
    placeId: 'place-1',
    placeName: 'P1',
    placeDeleted: false,
    kind: 'edit',
    status: 'pending',
    note: null,
    baseVersionNo: 4,
    createdBy: 'user-c',
    createdAt: '2026-12-21T10:00:00.000Z',
    decidedBy: null,
    decidedAt: null,
    decisionNote: null,
    ...overrides,
  };
}

describe('getPlaceProposalActions', () => {
  it('ẩn khi mình sửa thẳng được', () => {
    expect(getPlaceProposalActions(PLACE, true, [])).toEqual({ kind: 'hidden' });
  });

  it('ẩn khi quán chưa duyệt', () => {
    expect(getPlaceProposalActions({ ...PLACE, reviewStatus: 'pending' }, false, [])).toEqual({
      kind: 'hidden',
    });
  });

  it('ẩn khi quán đã xoá', () => {
    expect(
      getPlaceProposalActions({ ...PLACE, deletedAt: '2026-12-21T00:00:00.000Z' }, false, []),
    ).toEqual({ kind: 'hidden' });
  });

  it('chưa có đề xuất chờ thì cả hai id là null', () => {
    expect(getPlaceProposalActions(PLACE, false, [])).toEqual({
      kind: 'available',
      pendingEditId: null,
      pendingDeleteId: null,
    });
  });

  it('đã có đề xuất chờ từng loại thì trả đúng id', () => {
    const proposals = [
      makeProposal({ id: 'edit-1', kind: 'edit' }),
      makeProposal({ id: 'delete-1', kind: 'delete' }),
    ];
    expect(getPlaceProposalActions(PLACE, false, proposals)).toEqual({
      kind: 'available',
      pendingEditId: 'edit-1',
      pendingDeleteId: 'delete-1',
    });
  });

  it('không tính đề xuất của quán khác và đề xuất đã xử lý', () => {
    const proposals = [
      makeProposal({ id: 'other-place', placeId: 'place-2' }),
      makeProposal({ id: 'withdrawn', kind: 'delete', status: 'withdrawn' }),
      makeProposal({ id: 'approved', status: 'approved' }),
    ];
    expect(getPlaceProposalActions(PLACE, false, proposals)).toEqual({
      kind: 'available',
      pendingEditId: null,
      pendingDeleteId: null,
    });
  });
});

describe('getProposalDetailState', () => {
  it('manager với đề xuất sửa đang chờ: duyệt, từ chối, so sánh; không rút', () => {
    expect(
      getProposalDetailState({
        proposal: makeProposal(),
        role: 'manager',
        currentUserId: 'user-a',
        latestVersionNo: 4,
      }),
    ).toEqual({
      canDecide: true,
      canApprove: true,
      canWithdraw: false,
      isStale: false,
      showDiff: true,
    });
  });

  it('người gửi là user thường: chỉ rút, có so sánh, không cảnh báo khi chưa biết bản mới nhất', () => {
    expect(
      getProposalDetailState({
        proposal: makeProposal(),
        role: 'user',
        currentUserId: 'user-c',
        latestVersionNo: null,
      }),
    ).toEqual({
      canDecide: false,
      canApprove: false,
      canWithdraw: true,
      isStale: false,
      showDiff: true,
    });
  });

  it('user khác người gửi không làm gì được', () => {
    const state = getProposalDetailState({
      proposal: makeProposal(),
      role: 'user',
      currentUserId: 'user-b',
      latestVersionNo: null,
    });
    expect(state.canDecide).toBe(false);
    expect(state.canWithdraw).toBe(false);
  });

  it('đề xuất đã xử lý: không nút, không so sánh, không cảnh báo', () => {
    expect(
      getProposalDetailState({
        proposal: makeProposal({ status: 'approved' }),
        role: 'admin',
        currentUserId: 'user-c',
        latestVersionNo: 9,
      }),
    ).toEqual({
      canDecide: false,
      canApprove: false,
      canWithdraw: false,
      isStale: false,
      showDiff: false,
    });
  });

  it('quán đã xoá: manager chỉ từ chối được', () => {
    const state = getProposalDetailState({
      proposal: makeProposal({ placeDeleted: true }),
      role: 'manager',
      currentUserId: 'user-a',
      latestVersionNo: 4,
    });
    expect(state.canDecide).toBe(true);
    expect(state.canApprove).toBe(false);
  });

  it('quán không còn thấy thì không so sánh', () => {
    const state = getProposalDetailState({
      proposal: makeProposal({ placeName: null, placeDeleted: true }),
      role: 'user',
      currentUserId: 'user-c',
      latestVersionNo: null,
    });
    expect(state.showDiff).toBe(false);
  });

  it('bản mới nhất lớn hơn bản lúc gửi thì cảnh báo bản cũ', () => {
    const state = getProposalDetailState({
      proposal: makeProposal({ baseVersionNo: 5 }),
      role: 'manager',
      currentUserId: 'user-a',
      latestVersionNo: 6,
    });
    expect(state.isStale).toBe(true);
  });

  it('đề xuất xoá: không so sánh, không cảnh báo bản cũ', () => {
    const state = getProposalDetailState({
      proposal: makeProposal({ kind: 'delete', baseVersionNo: 1 }),
      role: 'manager',
      currentUserId: 'user-a',
      latestVersionNo: 6,
    });
    expect(state.showDiff).toBe(false);
    expect(state.isStale).toBe(false);
  });
});

describe('canApproveNow', () => {
  it('cần so sánh mà chưa tải được quán thì chưa duyệt được', () => {
    expect(canApproveNow({ canApprove: true, showDiff: true }, false)).toBe(false);
  });

  it('đã tải quán, hoặc không cần so sánh, thì duyệt được', () => {
    expect(canApproveNow({ canApprove: true, showDiff: true }, true)).toBe(true);
    expect(canApproveNow({ canApprove: true, showDiff: false }, false)).toBe(true);
  });

  it('không có quyền duyệt thì luôn là không', () => {
    expect(canApproveNow({ canApprove: false, showDiff: true }, true)).toBe(false);
  });
});

describe('describeProposalTarget', () => {
  it('có tên quán thì ghi tên', () => {
    expect(describeProposalTarget({ kind: 'edit', placeName: 'X' })).toBe('đề xuất sửa quán "X"');
    expect(describeProposalTarget({ kind: 'delete', placeName: 'X' })).toBe('đề xuất xoá quán "X"');
  });

  it('không còn thấy tên quán thì ghi quán đã bị xoá', () => {
    expect(describeProposalTarget({ kind: 'edit', placeName: null })).toBe(
      'đề xuất sửa của một quán đã bị xoá',
    );
  });
});
