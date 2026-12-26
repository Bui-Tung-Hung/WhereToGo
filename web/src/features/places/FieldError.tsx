/**
 * Dòng báo lỗi dưới một ô của form; không có lỗi thì không vẽ gì. `data-field-error` để
 * `useScrollToFirstError` tìm được lỗi đầu tiên trên trang.
 */
export function FieldError({ message }: { message?: string }): React.JSX.Element | null {
  if (!message) {
    return null;
  }
  return (
    <p className="wtg-caption" data-field-error style={{ color: 'var(--ion-color-danger)' }}>
      {message}
    </p>
  );
}
