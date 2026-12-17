import { describe, expect, it } from 'vitest';
import type { PlaceReviewStatus } from '../places/types';
import { getReviewPanelState } from './reviewPanelState';

/** Quán thử với người tạo, trạng thái duyệt, lý do và thời điểm xoá. */
function makePlace(
  userId: string,
  reviewStatus: PlaceReviewStatus,
  reviewNote: string | null = null,
  deletedAt: string | null = null,
) {
  return { userId, reviewStatus, reviewNote, deletedAt };
}

describe('getReviewPanelState', () => {
  it('quán đã duyệt thì không hiện khung', () => {
    expect(getReviewPanelState(makePlace('me', 'approved'), 'admin', 'me')).toEqual({
      kind: 'none',
    });
  });

  it('quán chờ duyệt: manager được duyệt', () => {
    expect(getReviewPanelState(makePlace('other', 'pending'), 'manager', 'me')).toEqual({
      kind: 'pending',
      canDecide: true,
    });
  });

  it('quán chờ duyệt: người tạo là user thì không được duyệt', () => {
    expect(getReviewPanelState(makePlace('me', 'pending'), 'user', 'me')).toEqual({
      kind: 'pending',
      canDecide: false,
    });
  });

  it('quán bị từ chối: người tạo được gửi lại, có lý do', () => {
    expect(getReviewPanelState(makePlace('me', 'rejected', 'Thiếu địa chỉ'), 'user', 'me')).toEqual(
      { kind: 'rejected', note: 'Thiếu địa chỉ', canResubmit: true },
    );
  });

  it('quán bị từ chối: manager không phải người tạo thì không được gửi lại', () => {
    expect(getReviewPanelState(makePlace('other', 'rejected'), 'manager', 'me')).toEqual({
      kind: 'rejected',
      note: null,
      canResubmit: false,
    });
  });

  it('quán đã xoá: manager được khôi phục', () => {
    expect(
      getReviewPanelState(
        makePlace('other', 'approved', null, '2026-12-15T00:00:00.000Z'),
        'manager',
        'me',
      ),
    ).toEqual({ kind: 'deleted', canUndelete: true });
  });

  it('quán đã xoá được xét trước quán chờ duyệt', () => {
    expect(
      getReviewPanelState(
        makePlace('me', 'pending', null, '2026-12-15T00:00:00.000Z'),
        'user',
        'me',
      ),
    ).toEqual({ kind: 'deleted', canUndelete: false });
  });
});
