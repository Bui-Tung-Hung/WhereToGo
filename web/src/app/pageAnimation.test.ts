import { createAnimation, iosTransitionAnimation, type AnimationBuilder } from '@ionic/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPageAnimation } from './pageAnimation';

const { INSTANT, SLIDE } = vi.hoisted(() => ({ INSTANT: 'đổi ngay', SLIDE: 'trượt' }));

vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ionic/react')>()),
  createAnimation: vi.fn(() => INSTANT),
  iosTransitionAnimation: vi.fn(() => SLIDE),
}));

const BASE_EL = document.createElement('div');
const OPTS = { direction: 'back' };

/** Giả lập trình duyệt lùi hoặc tới; `hasSwiped` là `undefined` thì giống máy cũ, không có thuộc tính này. */
function firePopState(hasSwiped: boolean | undefined): void {
  const event = new PopStateEvent('popstate');
  if (hasSwiped !== undefined) {
    Object.defineProperty(event, 'hasUAVisualTransition', { value: hasSwiped });
  }
  window.dispatchEvent(event);
}

describe('createPageAnimation', () => {
  let animate: AnimationBuilder;

  beforeEach(() => {
    window.history.replaceState(null, '', '#/home');
    vi.mocked(createAnimation).mockClear();
    vi.mocked(iosTransitionAnimation).mockClear();
    animate = createPageAnimation();
  });

  afterEach(() => window.history.replaceState(null, '', '#/'));

  it('M1: chưa lùi trang lần nào thì trượt, chuyển đúng hai tham số', () => {
    expect(animate(BASE_EL, OPTS)).toBe(SLIDE);
    expect(iosTransitionAnimation).toHaveBeenCalledWith(BASE_EL, OPTS);
  });

  it('M2: máy báo đã tự trượt thì đổi trang ngay', () => {
    firePopState(true);
    expect(animate(BASE_EL, OPTS)).toBe(INSTANT);
    expect(iosTransitionAnimation).not.toHaveBeenCalled();
  });

  it('M3: máy đã tự trượt, rồi mở trang khác thì trượt', () => {
    firePopState(true);
    window.history.pushState(null, '', '#/search');
    expect(animate(BASE_EL, OPTS)).toBe(SLIDE);
  });

  it('M4: lần lùi sau máy báo chưa trượt thì trượt, dù về cùng địa chỉ', () => {
    firePopState(true);
    firePopState(false);
    expect(animate(BASE_EL, OPTS)).toBe(SLIDE);
  });

  it('M5: máy cũ không báo gì thì trượt', () => {
    firePopState(undefined);
    expect(animate(BASE_EL, OPTS)).toBe(SLIDE);
  });

  it('M6: mỗi cú vuốt chỉ tính cho một lần đổi trang', () => {
    firePopState(true);
    animate(BASE_EL, OPTS);
    expect(animate(BASE_EL, OPTS)).toBe(SLIDE);
  });
});
