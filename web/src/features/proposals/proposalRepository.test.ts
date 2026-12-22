import { describe, expect, it, vi } from 'vitest';

// Hàm đổi dòng là hàm thuần; chặn client Supabase thật (cần biến môi trường) khi import repository.
vi.mock('../../lib/supabaseClient', () => ({ supabase: {} }));

import { ValidationError } from '../../lib/errors';
import { mapProposalDetailRow, mapProposalRow, type ProposalRow } from './proposalRepository';

function makeRow(overrides: Partial<ProposalRow> = {}): ProposalRow {
  return {
    id: 'proposal-1',
    place_id: 'place-1',
    kind: 'edit',
    status: 'pending',
    note: 'Thử đề xuất sửa',
    base_version_no: 4,
    created_by: 'user-c',
    created_at: '2026-12-21T10:00:00.000Z',
    decided_by: null,
    decided_at: null,
    decision_note: null,
    places: { name: 'P1', deleted_at: null },
    ...overrides,
  };
}

describe('mapProposalRow', () => {
  it('quán nhúng có tên thì có placeName, placeDeleted sai', () => {
    expect(mapProposalRow(makeRow())).toEqual({
      id: 'proposal-1',
      placeId: 'place-1',
      placeName: 'P1',
      placeDeleted: false,
      kind: 'edit',
      status: 'pending',
      note: 'Thử đề xuất sửa',
      baseVersionNo: 4,
      createdBy: 'user-c',
      createdAt: '2026-12-21T10:00:00.000Z',
      decidedBy: null,
      decidedAt: null,
      decisionNote: null,
    });
  });

  it('quán nhúng null thì placeName null, placeDeleted đúng', () => {
    const proposal = mapProposalRow(makeRow({ places: null }));
    expect(proposal.placeName).toBeNull();
    expect(proposal.placeDeleted).toBe(true);
  });

  it('quán đã xoá mềm thì placeDeleted đúng, vẫn có tên', () => {
    const proposal = mapProposalRow(
      makeRow({ places: { name: 'P1', deleted_at: '2026-12-21T11:00:00.000Z' } }),
    );
    expect(proposal.placeName).toBe('P1');
    expect(proposal.placeDeleted).toBe(true);
  });
});

describe('mapProposalDetailRow', () => {
  it('đề xuất xoá không có nội dung', () => {
    expect(
      mapProposalDetailRow({ ...makeRow({ kind: 'delete' }), payload: null }).payload,
    ).toBeNull();
  });

  it('nội dung đúng dạng thì đọc được', () => {
    const payload = { name: 'P1', category_ids: [], tag_ids: [], photos: [] };
    expect(mapProposalDetailRow({ ...makeRow(), payload }).payload).toEqual(payload);
  });

  it('nội dung hỏng thì ném ValidationError', () => {
    expect(() => mapProposalDetailRow({ ...makeRow(), payload: { name: 'P1' } })).toThrow(
      ValidationError,
    );
  });
});
