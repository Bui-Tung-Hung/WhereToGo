import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NoPersonalPlaces } from './NoPersonalPlaces';
import { PersonalViewHint } from './PersonalViewHint';

const view = vi.hoisted(() => ({ isPersonal: false, showAll: vi.fn() }));
vi.mock('./usePersonalView', () => ({ usePersonalView: () => view }));

describe('nhắc đang xem Cá nhân', () => {
  beforeEach(() => {
    view.isPersonal = true;
    view.showAll.mockClear();
  });
  afterEach(cleanup);

  it('M10. đang xem toàn bộ thì không hiện gì', () => {
    view.isPersonal = false;
    expect(render(<PersonalViewHint />).container).toBeEmptyDOMElement();
  });

  it('M10. đang xem Cá nhân thì có câu và nút "Xem toàn bộ"', () => {
    render(<PersonalViewHint />);
    expect(screen.getByText('Đang chỉ xem quán cá nhân.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Xem toàn bộ'));
    expect(view.showAll).toHaveBeenCalledTimes(1);
  });

  it('M10. chưa có quán cá nhân nào thì cũng có nút "Xem toàn bộ"', () => {
    render(<NoPersonalPlaces />);
    expect(screen.getByText('Chưa có quán cá nhân nào')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Xem toàn bộ'));
    expect(view.showAll).toHaveBeenCalledTimes(1);
  });
});
