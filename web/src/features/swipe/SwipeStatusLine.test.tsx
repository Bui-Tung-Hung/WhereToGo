import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SwipeStatusLine } from './SwipeStatusLine';

afterEach(cleanup);

describe('SwipeStatusLine', () => {
  it('V5. chưa thích quán nào thì chỉ có số thẻ còn lại', () => {
    render(<SwipeStatusLine remaining={7} likedCount={0} onOpenLiked={vi.fn()} />);

    expect(screen.getByText('Còn 7 địa điểm')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('V5. đã thích 2 quán thì có nút, bấm thì mở danh sách', () => {
    const onOpenLiked = vi.fn();
    render(<SwipeStatusLine remaining={5} likedCount={2} onOpenLiked={onOpenLiked} />);

    fireEvent.click(screen.getByRole('button', { name: 'Đã thích 2 quán · Xem' }));

    expect(onOpenLiked).toHaveBeenCalledTimes(1);
  });

  it('V5. không có bộ thẻ thì vẫn có nút, không có số thẻ', () => {
    render(<SwipeStatusLine remaining={null} likedCount={1} onOpenLiked={vi.fn()} />);

    expect(screen.queryByText(/^Còn/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Đã thích 1 quán · Xem' })).toBeInTheDocument();
  });

  it('V5. danh sách đang hiện ngay bên dưới thì không có nút', () => {
    render(<SwipeStatusLine remaining={0} likedCount={2} onOpenLiked={null} />);

    expect(screen.getByText('Còn 0 địa điểm')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
