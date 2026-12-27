export interface SwipeStatusLineProps {
  /** Số thẻ còn lại; `null` khi không có bộ thẻ nào. */
  remaining: number | null;
  likedCount: number;
  /** Mở danh sách quán vừa thích; `null` khi danh sách đang hiện ngay bên dưới. */
  onOpenLiked: (() => void) | null;
}

/** Hàng "Còn 7 địa điểm" và "Đã thích 2 quán · Xem" trên chồng thẻ (P9 PLAN-Y11.md). */
export function SwipeStatusLine({
  remaining,
  likedCount,
  onOpenLiked,
}: SwipeStatusLineProps): React.JSX.Element | null {
  const canOpenLiked = likedCount > 0 && onOpenLiked !== null;
  if (remaining === null && !canOpenLiked) {
    return null;
  }
  return (
    <div className="wtg-swipe-status">
      {remaining !== null && (
        <p className="wtg-swipe-status__remaining" aria-live="polite">
          Còn {remaining} địa điểm
        </p>
      )}
      {canOpenLiked && (
        <button type="button" className="wtg-swipe-status__liked" onClick={onOpenLiked}>
          Đã thích {likedCount} quán · <span>Xem</span>
        </button>
      )}
    </div>
  );
}
