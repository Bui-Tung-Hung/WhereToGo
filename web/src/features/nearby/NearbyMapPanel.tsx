import { IonButton, IonSpinner } from '@ionic/react';
import { PersonalViewHint } from '../personal-view/PersonalViewHint';
import { FartherPlaces } from '../place-scope/FartherPlaces';
import type { MapPanelState } from './mapPanel';

export interface NearbyMapPanelProps {
  state: MapPanelState;
  onExpand: (layer: number) => void;
  /** Tải lại quán khi lần tải trước bị lỗi. */
  onRetry: () => void;
}

/** Phần dưới bản đồ của trang Gần tôi (P17 PLAN-Y4.md); không có gì để nói thì không chiếm chỗ. */
export function NearbyMapPanel({
  state,
  onExpand,
  onRetry,
}: NearbyMapPanelProps): React.JSX.Element | null {
  if (state.kind === 'hidden') {
    return null;
  }
  return (
    <div className="wtg-nearby-panel" role="status">
      {state.kind === 'places' ? (
        <>
          {state.title !== null && <p className="wtg-nearby-panel__title">{state.title}</p>}
          <FartherPlaces nextLayer={state.nextLayer} onExpand={onExpand} />
          {state.withoutPin > 0 && (
            <p className="wtg-nearby-panel__note">
              {state.withoutPin} quán chưa có vị trí nên không có ghim.
            </p>
          )}
          {state.hasUnclearPin && (
            <p className="wtg-nearby-panel__note">Ghim mờ: quán chưa rõ thông tin đang lọc.</p>
          )}
        </>
      ) : (
        <>
          {state.kind === 'busy' && <IonSpinner aria-hidden="true" />}
          <p>{state.message}</p>
          {state.kind === 'error' && (
            <IonButton className="wtg-tap-target" fill="outline" onClick={onRetry}>
              Thử lại
            </IonButton>
          )}
        </>
      )}
      {'offersAll' in state && state.offersAll && <PersonalViewHint />}
    </div>
  );
}
