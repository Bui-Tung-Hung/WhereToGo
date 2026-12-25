import { IonButton, IonIcon, useIonAlert } from '@ionic/react';
import { closeOutline, locateOutline, searchOutline } from 'ionicons/icons';
import { useState, type Ref } from 'react';
import { toUserMessage } from '../../lib/errors';
import type { LatLng } from '../../shared/geo/distance';
import { simplifyAddress } from '../address-search/addressQuery';
import { AddressSearchModal } from '../address-search/AddressSearchModal';
import { getCurrentPosition } from '../location/geolocation';
import { FieldError } from './FieldError';

export interface PlaceFormLocationProps {
  /** Gắn vào khung của mục, để trang cuộn tới khi thiếu vị trí. */
  ref?: Ref<HTMLDivElement>;
  latitude: number | null;
  longitude: number | null;
  isRequired: boolean;
  /** Đọc địa chỉ đang có trong form, để điền sẵn vào ô tìm (P34). */
  getAddress: () => string | null;
  /** Link Google Maps vừa dán không có toạ độ. */
  showNoCoordsHint: boolean;
  errorMessage?: string;
  /** Đổi vị trí của quán; `null` là xoá. */
  onChange: (location: LatLng | null) => void;
}

/** Một địa chỉ đã chọn, kèm toạ độ để biết vị trí trong form có còn là của nó không. */
interface PickedAddress extends LatLng {
  label: string;
}

/**
 * Mục "Vị trí" của form địa điểm (P33–P36 PLAN-Y2.md): tìm theo địa chỉ, dùng vị trí hiện tại, hoặc
 * xoá. Link Google Maps có toạ độ thì form tự điền, không qua đây.
 */
export function PlaceFormLocation({
  ref,
  latitude,
  longitude,
  isRequired,
  getAddress,
  showNoCoordsHint,
  errorMessage,
  onChange,
}: PlaceFormLocationProps): React.JSX.Element {
  const [presentAlert] = useIonAlert();
  const [isLocating, setIsLocating] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [initialQuery, setInitialQuery] = useState('');
  const [pickedAddress, setPickedAddress] = useState<PickedAddress | null>(null);
  const isFromPickedAddress =
    pickedAddress !== null &&
    pickedAddress.latitude === latitude &&
    pickedAddress.longitude === longitude;

  function openAddressSearch(): void {
    setInitialQuery(simplifyAddress(getAddress() ?? ''));
    setIsSearchOpen(true);
  }

  function handlePick(location: LatLng, addressLabel: string | null): void {
    setPickedAddress(addressLabel === null ? null : { ...location, label: addressLabel });
    onChange(location);
  }

  async function handleUseCurrentLocation(): Promise<void> {
    setIsLocating(true);
    try {
      // D25: luôn ghi đè toạ độ đang có, không hỏi lại.
      const position = await getCurrentPosition();
      onChange({ latitude: position.latitude, longitude: position.longitude });
    } catch (error) {
      void presentAlert({ header: 'Lỗi', message: toUserMessage(error), buttons: ['Đóng'] });
    } finally {
      setIsLocating(false);
    }
  }

  return (
    <div className="wtg-group" ref={ref}>
      <p className="wtg-group-title">{isRequired ? 'Vị trí *' : 'Vị trí'}</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <IonButton
          className="wtg-tap-target"
          fill="outline"
          type="button"
          onClick={openAddressSearch}
        >
          <IonIcon icon={searchOutline} slot="start" aria-hidden="true" />
          Tìm theo địa chỉ
        </IonButton>
        <IonButton
          className="wtg-tap-target"
          fill="outline"
          type="button"
          disabled={isLocating}
          onClick={() => void handleUseCurrentLocation()}
        >
          <IonIcon icon={locateOutline} slot="start" aria-hidden="true" />
          Dùng vị trí hiện tại
        </IonButton>
        {latitude !== null && longitude !== null && (
          <IonButton
            className="wtg-tap-target"
            fill="clear"
            color="danger"
            type="button"
            onClick={() => onChange(null)}
          >
            <IonIcon icon={closeOutline} slot="start" aria-hidden="true" />
            Xoá vị trí
          </IonButton>
        )}
      </div>
      {latitude !== null && longitude !== null && (
        <p className="wtg-caption" style={{ marginTop: 8 }}>
          {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </p>
      )}
      {isFromPickedAddress && (
        <p className="wtg-caption" style={{ marginTop: 8 }}>
          Theo địa chỉ: {pickedAddress.label}. Có thể lệch vài trăm mét.
        </p>
      )}
      {showNoCoordsHint && latitude === null && (
        <p className="wtg-caption" style={{ marginTop: 8, color: 'var(--ion-color-medium)' }}>
          Link này không có vị trí. Bấm "Tìm theo địa chỉ", hoặc "Dùng vị trí hiện tại" nếu bạn đang
          ở đó.
        </p>
      )}
      <FieldError message={errorMessage} />
      <AddressSearchModal
        isOpen={isSearchOpen}
        initialQuery={initialQuery}
        onClose={() => setIsSearchOpen(false)}
        onPick={handlePick}
      />
    </div>
  );
}
