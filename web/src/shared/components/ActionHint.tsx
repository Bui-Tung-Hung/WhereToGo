import { IonButton } from '@ionic/react';
import './actionHint.css';

export interface ActionHintProps {
  text: string;
  /** Chữ trên nút. */
  label: string;
  onClick: () => void;
}

/** Một câu ngắn và một nút viền bên dưới, đứng giữa; dùng khi danh sách trống hoặc bị thu hẹp. */
export function ActionHint({ text, label, onClick }: ActionHintProps): React.JSX.Element {
  return (
    <div className="wtg-action-hint">
      <p>{text}</p>
      <IonButton className="wtg-tap-target" fill="outline" onClick={onClick}>
        {label}
      </IonButton>
    </div>
  );
}
