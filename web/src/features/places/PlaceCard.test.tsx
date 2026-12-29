import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlaceCard, type PlaceCardProps } from './PlaceCard';
import type { PlaceWithRelations } from './types';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

const PLACE = {
  id: 'quan-a',
  name: 'Quán A',
  status: 'not_visited',
  rating: null,
  priceMinVnd: null,
  priceMaxVnd: null,
  reviewStatus: 'approved',
  tagIds: [],
  photos: [],
} as unknown as PlaceWithRelations;

const NO_PURPOSES: ReadonlyMap<string, string> = new Map();
const REMOVE_NAME = 'Gỡ Quán A khỏi Cá nhân';

function renderCard(props: Partial<PlaceCardProps> = {}): void {
  render(<PlaceCard place={PLACE} purposeNameById={NO_PURPOSES} {...props} />);
}

/** Phần bấm để mở quán. */
function openArea(): HTMLElement {
  return screen.getByRole('button', { name: 'Quán A' });
}

describe('PlaceCard', () => {
  beforeEach(() => navigate.mockClear());
  afterEach(cleanup);

  it('M11. không truyền gì thêm thì không có nhãn, không có nút "Gỡ"', () => {
    renderCard();
    expect(screen.queryByText('Tôi đăng')).not.toBeInTheDocument();
    expect(screen.queryByText('Yêu thích')).not.toBeInTheDocument();
    expect(screen.queryByText('Đã thả tim')).not.toBeInTheDocument();
    expect(screen.queryByText('Gỡ')).not.toBeInTheDocument();
  });

  it('M11. có nhãn thì hiện đủ các nhãn', () => {
    renderCard({ marks: ['own', 'starred'] });
    expect(screen.getByText('Tôi đăng')).toBeInTheDocument();
    expect(screen.getByText('Yêu thích')).toBeInTheDocument();
  });

  it('M11. nút "Gỡ" nằm ngoài phần bấm mở quán, bấm thì không mở quán', () => {
    const onRemove = vi.fn();
    renderCard({ marks: ['liked'], onRemove });
    const remove = screen.getByLabelText(REMOVE_NAME);
    expect(openArea()).not.toContainElement(remove);

    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('M11. bấm, phím Enter và dấu cách ở phần còn lại vẫn mở quán', () => {
    const onRemove = vi.fn();
    renderCard({ onRemove });
    fireEvent.click(openArea());
    fireEvent.keyDown(openArea(), { key: 'Enter' });
    fireEvent.keyDown(openArea(), { key: ' ' });
    expect(navigate.mock.calls).toEqual([
      ['/places/quan-a'],
      ['/places/quan-a'],
      ['/places/quan-a'],
    ]);
    expect(onRemove).not.toHaveBeenCalled();
  });
});
