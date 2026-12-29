import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlaceWithRelations } from '../places/types';
import { SwipeEmptyState, type SwipeEmptyStateProps } from './SwipeEmptyState';

const view = vi.hoisted(() => ({ isPersonal: false, showAll: vi.fn() }));
vi.mock('../personal-view/usePersonalView', () => ({ usePersonalView: () => view }));
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('../place-scope/usePlaceScope', () => ({
  usePlaceScope: () => ({ scope: { kind: 'everywhere', origin: null }, openPicker: vi.fn() }),
}));
// Không cần vẽ từng quán vừa thích.
vi.mock('./LikedPlaceList', () => ({ LikedPlaceList: () => <p>danh sách vừa thích</p> }));

const HINT = 'Đang chỉ xem quán cá nhân.';
const LIKED = [{ id: 'a' } as PlaceWithRelations];

function renderState(props: Pick<SwipeEmptyStateProps, 'kind'> & Partial<SwipeEmptyStateProps>) {
  render(
    <SwipeEmptyState
      isOnline
      nextLayer={null}
      onExpand={vi.fn()}
      onRestart={vi.fn()}
      onClearFilter={null}
      likedPlaces={[]}
      onOpenInfo={vi.fn()}
      {...props}
    />,
  );
}

const HINTED_STATES: {
  name: string;
  props: Pick<SwipeEmptyStateProps, 'kind'> & Partial<SwipeEmptyStateProps>;
}[] = [
  { name: 'ngoài khu vực', props: { kind: 'no-area' } },
  { name: 'bộ lọc không khớp', props: { kind: 'no-match' } },
  { name: 'đã xem hết, chưa thích quán nào', props: { kind: 'finished' } },
  { name: 'đã xem hết, có danh sách vừa thích', props: { kind: 'finished', likedPlaces: LIKED } },
];

describe('SwipeEmptyState khi xem Cá nhân', () => {
  beforeEach(() => {
    view.isPersonal = true;
    view.showAll.mockClear();
  });
  afterEach(cleanup);

  it('M15. chưa có quán cá nhân nào: nói rõ và có nút "Xem toàn bộ"', () => {
    renderState({ kind: 'no-personal' });
    expect(screen.getByText('Chưa có quán cá nhân nào')).toBeInTheDocument();
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Xem toàn bộ'));
    expect(view.showAll).toHaveBeenCalledTimes(1);
  });

  it.each(HINTED_STATES)('M15. $name: nhắc đang chỉ xem quán cá nhân', ({ props }) => {
    renderState(props);
    expect(screen.getByText(HINT)).toBeInTheDocument();
  });

  it.each(HINTED_STATES)('M15. $name, đang xem toàn bộ: không nhắc', ({ props }) => {
    view.isPersonal = false;
    renderState(props);
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  });

  it('M15. kho chưa có quán nào thì không nhắc', () => {
    renderState({ kind: 'no-places' });
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  });
});
