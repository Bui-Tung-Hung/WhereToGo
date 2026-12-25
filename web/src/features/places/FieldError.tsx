/** Dòng báo lỗi dưới một ô của form; không có lỗi thì không vẽ gì. */
export function FieldError({ message }: { message?: string }): React.JSX.Element | null {
  if (!message) {
    return null;
  }
  return (
    <p className="wtg-caption" style={{ color: 'var(--ion-color-danger)' }}>
      {message}
    </p>
  );
}
