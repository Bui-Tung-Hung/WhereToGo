import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useNewPlaceDraft } from './useNewPlaceDraft';

/** Hàm trang đăng ký với Ionic ở lần vẽ gần nhất; test tự gọi để giả lập trang hiện và trang bị che. */
const page = vi.hoisted(() => ({ enter: () => {}, leave: () => {} }));

vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  useIonViewWillEnter: (callback: () => void) => {
    page.enter = callback;
  },
  useIonViewDidLeave: (callback: () => void) => {
    page.leave = callback;
  },
}));

/** Mở form thêm quán lần đầu. */
function openForm() {
  const onRestart = vi.fn();
  const { result } = renderHook(() => useNewPlaceDraft(onRestart));
  const enterPage = (): void => act(() => page.enter());
  const leavePage = (): void => act(() => page.leave());
  const close = (): void => act(() => result.current.close());
  enterPage();
  return { result, onRestart, enterPage, leavePage, close, firstId: result.current.placeId };
}

describe('useNewPlaceDraft', () => {
  afterEach(cleanup);

  it('N1: bỏ hoặc lưu xong thì chờ trang bị che mới bắt đầu lần mới', () => {
    const { result, onRestart, leavePage, close, firstId } = openForm();
    close();
    expect(onRestart).not.toHaveBeenCalled();
    expect(result.current.placeId).toBe(firstId);

    leavePage();
    expect(onRestart).toHaveBeenCalledTimes(1);
    expect(result.current.placeId).not.toBe(firstId);
  });

  it('N2: vuốt về mà chưa bỏ, chưa lưu thì giữ nguyên', () => {
    const { result, onRestart, enterPage, leavePage, firstId } = openForm();
    leavePage();
    enterPage();
    expect(onRestart).not.toHaveBeenCalled();
    expect(result.current.placeId).toBe(firstId);
  });

  it('N3: lưu xong sau khi đã rời trang thì bắt đầu lần mới ngay', () => {
    const { result, onRestart, leavePage, close, firstId } = openForm();
    leavePage();
    close();
    expect(onRestart).toHaveBeenCalledTimes(1);
    expect(result.current.placeId).not.toBe(firstId);
  });

  it('N4: rời trang, mở lại rồi mới lưu xong thì chờ lần bị che kế tiếp', () => {
    const { onRestart, enterPage, leavePage, close } = openForm();
    leavePage();
    enterPage();
    close();
    expect(onRestart).not.toHaveBeenCalled();

    leavePage();
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  it('N5: kết quả về muộn của lần trước bị nhận ra là cũ', () => {
    const { result, leavePage, close } = openForm();
    const isFirstCurrent = result.current.isCurrent;
    expect(isFirstCurrent()).toBe(true);

    close();
    leavePage();
    expect(isFirstCurrent()).toBe(false);
    expect(result.current.isCurrent()).toBe(true);
  });

  it('N6: lần mới mà chưa bỏ, chưa lưu thì rời trang không xoá gì', () => {
    const { result, onRestart, enterPage, leavePage, close } = openForm();
    close();
    leavePage();
    const secondId = result.current.placeId;

    enterPage();
    leavePage();
    expect(onRestart).toHaveBeenCalledTimes(1);
    expect(result.current.placeId).toBe(secondId);
  });
});
