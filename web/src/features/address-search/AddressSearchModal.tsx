import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonSearchbar,
  IonTitle,
  IonToolbar,
  type SearchbarCustomEvent,
} from '@ionic/react';
import { locationOutline } from 'ionicons/icons';
import { useState } from 'react';
import type { LatLng } from '../../shared/geo/distance';
import { submitOnEnter } from '../../shared/keyboard/submitOnEnter';
import { parseLatLngPair } from '../maps-link/parseGoogleMapsUrl';
import { AddressSearchResults } from './AddressSearchResults';
import { useAddressSearch } from './useAddressSearch';

export interface AddressSearchModalProps {
  isOpen: boolean;
  /** Chữ điền sẵn vào ô tìm mỗi lần mở. */
  initialQuery: string;
  onClose: () => void;
  /** `addressLabel` là nhãn của địa chỉ đã chọn, hoặc `null` khi người dùng nhập toạ độ. */
  onPick: (location: LatLng, addressLabel: string | null) => void;
}

/** Bảng "Tìm theo địa chỉ" của form địa điểm (P34 PLAN-Y2.md). Chọn xong là đóng. */
export function AddressSearchModal({
  isOpen,
  onClose,
  ...contentProps
}: AddressSearchModalProps): React.JSX.Element {
  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Tìm theo địa chỉ</IonTitle>
          <IonButtons slot="end">
            <IonButton className="wtg-tap-target" onClick={onClose}>
              Đóng
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <AddressSearchContent onClose={onClose} {...contentProps} />
      </IonContent>
    </IonModal>
  );
}

/** Nội dung bảng, tách riêng để ô tìm được điền lại mỗi lần mở (Ionic gỡ nội dung khi đóng). */
function AddressSearchContent({
  initialQuery,
  onClose,
  onPick,
}: Omit<AddressSearchModalProps, 'isOpen'>): React.JSX.Element {
  const [query, setQuery] = useState(initialQuery);
  const addressSearch = useAddressSearch();
  // Toạ độ được nhận ngay trên máy, không gửi đi tìm.
  const typedLocation = parseLatLngPair(query);

  function pick(location: LatLng, addressLabel: string | null): void {
    onPick(location, addressLabel);
    onClose();
  }

  function handleSubmit(): void {
    if (typedLocation) {
      pick(typedLocation, null);
    } else {
      addressSearch.search(query);
    }
  }

  return (
    <>
      <IonSearchbar
        placeholder="Số nhà, đường, tỉnh hoặc thành phố"
        enterkeyhint="search"
        value={query}
        onIonInput={(event: SearchbarCustomEvent) => setQuery(event.detail.value ?? '')}
        onKeyDown={submitOnEnter(handleSubmit)}
      />
      {typedLocation ? (
        <IonList inset>
          <IonItem
            button
            detail={false}
            className="wtg-tap-target"
            onClick={() => pick(typedLocation, null)}
          >
            <IonIcon slot="start" icon={locationOutline} aria-hidden="true" />
            <IonLabel className="ion-text-wrap">
              Dùng toạ độ {typedLocation.latitude}, {typedLocation.longitude}
            </IonLabel>
          </IonItem>
        </IonList>
      ) : (
        <AddressSearchResults
          query={query}
          addressSearch={addressSearch}
          failureMessage="Chưa tìm được địa chỉ lúc này. Thử lại sau, hoặc lấy vị trí bằng cách khác."
          onPick={({ label, latitude, longitude }) => pick({ latitude, longitude }, label)}
        />
      )}
      <p className="wtg-address-search__note">
        Cũng dán được toạ độ chép từ Google Maps, ví dụ 10.77253, 106.69804.
      </p>
    </>
  );
}
