import { IonBadge } from '@ionic/react';
import type { ProposalStatus } from './types';

export interface ProposalStatusBadgeProps {
  status: ProposalStatus;
}

/** Nhãn và màu Ionic của các trạng thái đề xuất (P8 PLAN-SELFHOST-2C.md). */
const PROPOSAL_STATUS_CONFIG: Record<ProposalStatus, { label: string; color: string }> = {
  pending: { label: 'Chờ duyệt', color: 'warning' },
  approved: { label: 'Đã duyệt', color: 'success' },
  rejected: { label: 'Bị từ chối', color: 'danger' },
  withdrawn: { label: 'Đã rút', color: 'medium' },
};

/** Nhãn trạng thái của một đề xuất. */
export function ProposalStatusBadge({ status }: ProposalStatusBadgeProps): React.JSX.Element {
  const { label, color } = PROPOSAL_STATUS_CONFIG[status];
  return <IonBadge color={color}>{label}</IonBadge>;
}
