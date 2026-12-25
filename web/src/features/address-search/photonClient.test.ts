import { describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '../../lib/errors';
import { searchAddress } from './photonClient';

function respondWith(status: number, body: unknown) {
  return vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

describe('searchAddress', () => {
  it('chỉ gửi chữ đã gõ, ngôn ngữ và khung bao Việt Nam, không gửi vị trí (H4)', async () => {
    const fetchImpl = respondWith(200, { features: [] });

    await expect(searchAddress('13 Lò Đúc, Hà Nội', fetchImpl)).resolves.toEqual([]);

    const url = new URL(String(fetchImpl.mock.calls[0]?.[0]));
    expect(url.origin + url.pathname).toBe('https://photon.komoot.io/api/');
    expect(url.searchParams.get('q')).toBe('13 Lò Đúc, Hà Nội');
    expect(url.searchParams.get('lang')).toBe('default');
    expect(url.searchParams.get('bbox')).toBe('102,8,112.5,23.5');
    expect([...url.searchParams.keys()].sort()).toEqual(['bbox', 'lang', 'limit', 'q']);
  });

  it('mất mạng thì ném NetworkError (H5)', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(searchAddress('Vinh', fetchImpl)).rejects.toBeInstanceOf(NetworkError);
  });

  it('máy chủ trả 429 thì ném ApiError kèm mã trạng thái (H5)', async () => {
    const error = await searchAddress('Vinh', respondWith(429, {})).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(429);
  });
});
