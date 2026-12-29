import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlaceWithRelations } from '../places/types';
import { LikedPlacesSheet } from './LikedPlacesSheet';

// Chỉ cần biết trang bảo bảng mở hay đóng, nên không vẽ phần bên trong.
vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  IonModal: ({ isOpen }: { isOpen: boolean }) => <p>{isOpen ? 'mở' : 'đóng'}</p>,
}));

const PLACE = { id: 'a' } as PlaceWithRelations;

function sheet(isOpen: boolean, places: PlaceWithRelations[]): React.JSX.Element {
  return (
    <LikedPlacesSheet isOpen={isOpen} places={places} onDidDismiss={vi.fn()} onOpenInfo={vi.fn()} />
  );
}

describe('LikedPlacesSheet', () => {
  afterEach(cleanup);

  it('V7. đang mở mà không còn quán nào thì tự đóng', () => {
    const { rerender } = render(sheet(true, [PLACE]));
    expect(screen.getByText('mở')).toBeInTheDocument();

    rerender(sheet(true, []));
    expect(screen.getByText('đóng')).toBeInTheDocument();
  });

  it('V7. chưa bấm "Xem" thì không mở', () => {
    render(sheet(false, [PLACE]));
    expect(screen.getByText('đóng')).toBeInTheDocument();
  });
});
