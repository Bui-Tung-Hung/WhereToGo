import { IonBadge } from '@ionic/react';
import type { PlaceReviewStatus } from './types';

export interface ReviewStatusBadgeProps {
  status: PlaceReviewStatus;
}

/** Nhãn và màu Ionic của các trạng thái duyệt cần hiện (P17 PLAN-SELFHOST-2A.md). */
const REVIEW_STATUS_CONFIG: Record<
  Exclude<PlaceReviewStatus, 'approved'>,
  { label: string; color: string }
> = {
  pending: { label: 'Chờ duyệt', color: 'warning' },
  rejected: { label: 'Bị từ chối', color: 'danger' },
};

/** Nhãn "Chờ duyệt" / "Bị từ chối" của một quán; quán đã duyệt không hiện gì. */
export function ReviewStatusBadge({ status }: ReviewStatusBadgeProps): React.JSX.Element | null {
  if (status === 'approved') {
    return null;
  }
  const { label, color } = REVIEW_STATUS_CONFIG[status];
  return <IonBadge color={color}>{label}</IonBadge>;
}
