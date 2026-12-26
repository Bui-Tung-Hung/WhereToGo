import { cleanup, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from './FieldError';
import { useScrollToFirstError } from './useScrollToFirstError';

/** Chữ của các dòng lỗi đã được cuộn tới, theo thứ tự. */
const scrolledTo: (string | null)[] = [];

function TestForm({
  submitCount,
  nameError,
  groupError,
}: {
  submitCount: number;
  nameError?: string;
  groupError?: string;
}): React.JSX.Element {
  const formRef = useRef<HTMLDivElement>(null);
  useScrollToFirstError(formRef, submitCount);
  return (
    <div ref={formRef}>
      <input aria-label="Tên" />
      <FieldError message={nameError} />
      <FieldError message={groupError} />
    </div>
  );
}

describe('useScrollToFirstError', () => {
  beforeEach(() => {
    scrolledTo.length = 0;
    // jsdom không có scrollIntoView.
    Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
      scrolledTo.push(this.textContent);
    });
  });

  afterEach(cleanup);

  it('F10. hai lỗi thì cuộn tới lỗi trên cùng, và bỏ chọn ô đang gõ', () => {
    const { rerender, getByLabelText } = render(<TestForm submitCount={0} />);
    getByLabelText('Tên').focus();
    rerender(<TestForm submitCount={1} nameError="Thiếu tên" groupError="Thiếu nhóm" />);
    expect(scrolledTo).toEqual(['Thiếu tên']);
    expect(document.activeElement).toBe(document.body);
  });

  it('F10. bấm Lưu lần nữa thì cuộn lại, tới lỗi còn lại', () => {
    const { rerender } = render(<TestForm submitCount={1} nameError="Thiếu tên" />);
    rerender(<TestForm submitCount={2} groupError="Thiếu nhóm" />);
    expect(scrolledTo).toEqual(['Thiếu tên', 'Thiếu nhóm']);
  });

  it('F10. lỗi đổi mà không bấm Lưu thì không cuộn, vẫn giữ ô đang gõ', () => {
    const { rerender, getByLabelText } = render(
      <TestForm submitCount={1} nameError="Thiếu tên" groupError="Thiếu nhóm" />,
    );
    scrolledTo.length = 0;
    getByLabelText('Tên').focus();
    rerender(<TestForm submitCount={1} groupError="Thiếu nhóm" />);
    expect(scrolledTo).toEqual([]);
    expect(document.activeElement).toBe(getByLabelText('Tên'));
  });

  it('F10. không có lỗi thì không làm gì', () => {
    const { rerender } = render(<TestForm submitCount={0} groupError="Thiếu nhóm" />);
    rerender(<TestForm submitCount={1} />);
    expect(scrolledTo).toEqual([]);
  });
});
