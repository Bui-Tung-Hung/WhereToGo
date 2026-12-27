import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlaceWithRelations } from '../places/types';

const places = [
  {
    id: 'a',
    name: 'OM Nướng - Ba Son',
    address: '2 Tôn Đức Thắng',
    googleMapsUrl: null,
    latitude: 10.7725,
    longitude: 106.698,
    reviewStatus: 'approved',
  },
] as PlaceWithRelations[];

vi.mock('../places/placeQueries', () => ({ usePlaces: () => ({ data: places }) }));
// Bảng thông tin nhanh có test riêng của nó; ở đây chỉ cần biết nó nhận quán nào.
vi.mock('../places/PlaceInfoSheet', () => ({
  PlaceInfoSheet: ({ place }: { place: PlaceWithRelations | null }) =>
    place && <p>Bảng thông tin: {place.name}</p>,
}));

import { SimilarPlacesHint } from './SimilarPlacesHint';
import type { PlaceCandidate } from './similarPlaces';

function renderHint(overrides: Partial<PlaceCandidate> = {}) {
  const candidate: PlaceCandidate = {
    id: 'moi',
    name: 'OM Nướng',
    googleMapsUrl: null,
    latitude: 10.7726,
    longitude: 106.698,
    ...overrides,
  };
  return render(<SimilarPlacesHint candidate={candidate} />);
}

describe('SimilarPlacesHint', () => {
  afterEach(cleanup);

  it('D7. không có quán giống thì không vẽ gì', () => {
    const { container } = renderHint({ name: 'Cơm Niêu Ngọc Hiền' });
    expect(container.innerHTML).toBe('');
  });

  it('D7. có quán giống thì hiện tên và địa chỉ, bấm thì mở bảng thông tin', async () => {
    renderHint();
    expect(screen.getByRole('status').textContent).toContain('Có vẻ đã có quán này');
    expect(await screen.findByText('2 Tôn Đức Thắng')).toBeInTheDocument();
    expect(screen.queryByText(/Bảng thông tin/)).toBeNull();

    fireEvent.click(await screen.findByText('OM Nướng - Ba Son'));

    expect(screen.getByText('Bảng thông tin: OM Nướng - Ba Son')).toBeInTheDocument();
  });

  it('D7. quán mang đúng mã đang giữ thì không hiện', () => {
    const { container } = renderHint({ id: 'a' });
    expect(container.innerHTML).toBe('');
  });
});
