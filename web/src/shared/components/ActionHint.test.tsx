import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ActionHint } from './ActionHint';

describe('ActionHint', () => {
  it('hiện câu và nút, bấm nút thì gọi hàm', () => {
    const onClick = vi.fn();
    render(<ActionHint text="Hết quán gần đây." label="Tìm xa thêm" onClick={onClick} />);

    expect(screen.getByText('Hết quán gần đây.')).toBeTruthy();
    fireEvent.click(screen.getByText('Tìm xa thêm'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
