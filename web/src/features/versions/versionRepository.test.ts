import { describe, expect, it, vi } from 'vitest';

// Hàm đổi dòng là hàm thuần; chặn client Supabase thật (cần biến môi trường) khi import repository.
vi.mock('../../lib/supabaseClient', () => ({ supabase: {} }));

import { ValidationError } from '../../lib/errors';
import { mapVersionDetailRow, mapVersionRow, type VersionRow } from './versionRepository';

function makeRow(overrides: Partial<VersionRow> = {}): VersionRow {
  return {
    id: 'version-7',
    place_id: 'place-1',
    version_no: 7,
    reason: 'restore',
    proposal_id: null,
    restored_from: 'version-4',
    created_by: 'user-1',
    created_at: '2026-12-21T10:00:00.000Z',
    ...overrides,
  };
}

describe('mapVersionRow', () => {
  it('đổi đúng tên trường', () => {
    expect(mapVersionRow(makeRow())).toEqual({
      id: 'version-7',
      placeId: 'place-1',
      versionNo: 7,
      reason: 'restore',
      proposalId: null,
      restoredFrom: 'version-4',
      createdBy: 'user-1',
      createdAt: '2026-12-21T10:00:00.000Z',
    });
  });
});

describe('mapVersionDetailRow', () => {
  it('đọc ảnh chụp đúng dạng', () => {
    const snapshot = { name: 'Phở khô', category_ids: [], tag_ids: [], photos: [] };
    expect(mapVersionDetailRow({ ...makeRow(), snapshot }).snapshot).toEqual(snapshot);
  });

  it('ảnh chụp hỏng thì ném ValidationError', () => {
    expect(() => mapVersionDetailRow({ ...makeRow(), snapshot: { name: 'x' } })).toThrow(
      ValidationError,
    );
  });
});
