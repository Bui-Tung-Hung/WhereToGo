import { IonIcon } from '@ionic/react';
import { locationOutline, navigateOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { groupLabel } from '../place-scope/placeScope';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { HomeCardLayout } from './HomeCardLayout';

export interface NearbyCardProps {
  /** Vị trí của thẻ trong danh sách trang chủ. */
  cascadeIndex: number;
}

/**
 * Thẻ "Gần tôi" dưới các thẻ nhóm (U4): chuyển khu vực về gần vị trí của tôi (P20 PLAN-Y2.md) rồi mở
 * trang Gần tôi (bản đồ — P9 PLAN-Y4.md). Đang có nhóm thì giữ nhóm, thẻ mang tên nhóm (P28 PLAN-Y4.md).
 */
export function NearbyCard({ cascadeIndex }: NearbyCardProps): React.JSX.Element {
  const navigate = useNavigate();
  const { choice, chooseNearMe } = usePlaceScope();
  const label = choice.center.kind === 'group' ? groupLabel(choice.center.people) : 'Gần tôi';
  return (
    <HomeCardLayout
      icon={locationOutline}
      label={label}
      prompt="Quanh đây có gì?"
      aside={
        <div className="wtg-nearby-icon" aria-hidden="true">
          <IonIcon icon={navigateOutline} />
        </div>
      }
      ariaLabel={label}
      onOpen={() => {
        chooseNearMe();
        navigate('/nearby');
      }}
      cascadeIndex={cascadeIndex}
    />
  );
}
