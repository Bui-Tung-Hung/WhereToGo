import { PostgrestError } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlacePayload } from './placePayload';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../../lib/supabaseClient', () => ({ supabase: { rpc } }));

import { saveNewPlaceRecord } from './placeRepository';

const PAYLOAD = { name: 'Phở khô' } as PlacePayload;
const ARGS = { p_place_id: 'quan-1', p_payload: PAYLOAD };

const OK = { data: null, error: null, status: 204 };

function failure(code: string, message = 'loi', status = 400) {
  return {
    data: null,
    error: new PostgrestError({ code, message, details: '', hint: '' }),
    status,
  };
}

const ALREADY_CREATED = failure(
  '23505',
  'duplicate key value violates unique constraint "places_pkey"',
  409,
);

describe('saveNewPlaceRecord', () => {
  beforeEach(() => rpc.mockReset());

  it('D6. tạo được thì không gọi sửa', async () => {
    rpc.mockResolvedValueOnce(OK);
    await expect(saveNewPlaceRecord('quan-1', PAYLOAD)).resolves.toBe('saved');
    expect(rpc.mock.calls).toEqual([['create_place', ARGS]]);
  });

  it('D6. mã đã tồn tại thì sửa quán đó với cùng mã và dữ liệu', async () => {
    rpc.mockResolvedValueOnce(ALREADY_CREATED).mockResolvedValueOnce(OK);
    await expect(saveNewPlaceRecord('quan-1', PAYLOAD)).resolves.toBe('saved');
    expect(rpc.mock.calls).toEqual([
      ['create_place', ARGS],
      ['update_place', ARGS],
    ]);
  });

  it('D6. quán đã được duyệt nên không sửa được: giữ bản đã duyệt', async () => {
    rpc.mockResolvedValueOnce(ALREADY_CREATED).mockResolvedValueOnce(failure('42501'));
    await expect(saveNewPlaceRecord('quan-1', PAYLOAD)).resolves.toBe('kept_approved');
  });

  it('D6. lần sửa gặp lỗi khác thì ném tiếp', async () => {
    rpc.mockResolvedValueOnce(ALREADY_CREATED).mockResolvedValueOnce(failure('55000'));
    await expect(saveNewPlaceRecord('quan-1', PAYLOAD)).rejects.toMatchObject({ code: '55000' });
  });

  it.each([
    ['trùng khoá của bảng khác', failure('23505', 'unique constraint "photos_pkey"', 409)],
    ['không có quyền', failure('42501')],
    ['quá giới hạn', failure('PT429')],
  ])('D6. lần tạo lỗi vì %s thì ném tiếp, không gọi sửa', async (_name, response) => {
    rpc.mockResolvedValueOnce(response);
    await expect(saveNewPlaceRecord('quan-1', PAYLOAD)).rejects.toMatchObject({
      code: response.error.code,
    });
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});
