import { IonReactMemoryRouter } from '@ionic/react-router';
import { act, cleanup, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { Route, Routes, useLocation, useNavigate, type NavigateFunction } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { useReturnToPage } from './useReturnToPage';

const LIST = '/list';
const PLACE = '/places/a';
/** Các trang gọi `useReturnToPage` trong app: form thêm, form sửa, trang một phiên bản. */
const PAGES_THAT_RETURN = ['/places/new', '/places/:id/edit', '/places/:id/versions/:versionId'];

type ReturnToPage = ReturnType<typeof useReturnToPage>;

/** Đưa hàm điều hướng chung ra cho test và in đường dẫn đang mở. */
function Shell({ onReady }: { onReady: (navigate: NavigateFunction) => void }) {
  const navigate = useNavigate();
  useEffect(() => onReady(navigate), [navigate, onReady]);
  return <p data-testid="path">{useLocation().pathname}</p>;
}

/** Một trang có gọi `useReturnToPage`, đưa hàm đó ra cho test. */
function ReturningPage({ onOpen }: { onOpen: (returnToPage: ReturnToPage) => void }) {
  const returnToPage = useReturnToPage();
  useEffect(() => onOpen(returnToPage), [returnToPage, onOpen]);
  return null;
}

/** Mở app ở danh sách, trên bộ điều hướng thật của Ionic; mỗi bước trả về đường dẫn đang mở. */
function openAppAtList() {
  let navigate: NavigateFunction | undefined;
  let returnToPage: ReturnToPage | undefined;
  const keepNavigate = (value: NavigateFunction): void => {
    navigate = value;
  };
  const keepReturnToPage = (value: ReturnToPage): void => {
    returnToPage = value;
  };
  render(
    <IonReactMemoryRouter initialEntries={[LIST]}>
      <Shell onReady={keepNavigate} />
      <Routes>
        {PAGES_THAT_RETURN.map((path) => (
          <Route key={path} path={path} element={<ReturningPage onOpen={keepReturnToPage} />} />
        ))}
        <Route path="*" element={null} />
      </Routes>
    </IonReactMemoryRouter>,
  );
  async function step(move: () => void): Promise<string | null> {
    await act(async () => {
      move();
      // Ionic ghi lịch sử sau khi react-router đổi trang.
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    return screen.getByTestId('path').textContent;
  }
  return {
    open: (path: string) => step(() => void navigate?.(path)),
    back: () => step(() => void navigate?.(-1)),
    /** Gọi hàm của trang mở gần nhất có `useReturnToPage`, kể cả khi trang đó đã đóng. */
    returnTo: (path: string) => step(() => returnToPage?.(path)),
  };
}

describe('useReturnToPage', () => {
  afterEach(cleanup);

  it('F12: sửa quán xong, quay về một lần là ra danh sách', async () => {
    const app = openAppAtList();
    await app.open(PLACE);
    await app.open(`${PLACE}/edit`);
    expect(await app.returnTo(PLACE)).toBe(PLACE);
    expect(await app.back()).toBe(LIST);
  });

  it('F13: thêm quán mới xong, trang quán thay chỗ form', async () => {
    const app = openAppAtList();
    await app.open('/places/new');
    expect(await app.returnTo(PLACE)).toBe(PLACE);
    expect(await app.back()).toBe(LIST);
  });

  it('F14: khôi phục bản cũ xong, quay về lần lượt trang quán rồi danh sách', async () => {
    const app = openAppAtList();
    await app.open(PLACE);
    await app.open(`${PLACE}/history`);
    await app.open(`${PLACE}/versions/1`);
    expect(await app.returnTo(`${PLACE}/history`)).toBe(`${PLACE}/history`);
    expect(await app.back()).toBe(PLACE);
    expect(await app.back()).toBe(LIST);
  });

  it('F15: đã rời form sửa lúc đang lưu thì lưu xong vẫn ở trang quán', async () => {
    const app = openAppAtList();
    await app.open(PLACE);
    await app.open(`${PLACE}/edit`);
    expect(await app.returnTo(PLACE)).toBe(PLACE);
    await app.open(`${PLACE}/edit`);
    expect(await app.back()).toBe(PLACE);
    expect(await app.returnTo(PLACE)).toBe(PLACE);
    expect(await app.back()).toBe(LIST);
  });

  it('F16: đã rời form thêm lúc đang lưu thì lưu xong vẫn ở danh sách', async () => {
    const app = openAppAtList();
    await app.open('/places/new');
    expect(await app.back()).toBe(LIST);
    expect(await app.returnTo(PLACE)).toBe(LIST);
  });
});
