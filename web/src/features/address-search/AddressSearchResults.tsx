import { IonIcon, IonItem, IonLabel, IonList, IonSpinner } from '@ionic/react';
import { locationOutline, searchOutline } from 'ionicons/icons';
import type { AddressResult } from './photonResponse';
import type { AddressSearch } from './useAddressSearch';
import './addressSearch.css';

export interface AddressSearchResultsProps {
  /** Chữ đang có trong ô tìm. */
  query: string;
  addressSearch: AddressSearch;
  /** Câu báo khi không tìm được (P30), gồm cả cách khác để đi tiếp. */
  failureMessage: string;
  onPick: (result: AddressResult) => void;
}

/**
 * Phần dưới ô tìm địa chỉ (P28, P30, P35 PLAN-Y2.md): dòng bấm để tìm, rồi các địa chỉ tìm được.
 * Kết quả chỉ hiện khi chữ trong ô vẫn đúng là chữ đã tìm.
 */
export function AddressSearchResults({
  query,
  addressSearch,
  failureMessage,
  onPick,
}: AddressSearchResultsProps): React.JSX.Element | null {
  const { searchedQuery, results, isSearching, hasFailed, search } = addressSearch;
  const text = query.trim();
  if (text === '') {
    return null;
  }

  if (text === searchedQuery && isSearching) {
    return (
      <div className="wtg-address-search__spinner">
        <IonSpinner aria-label="Đang tìm địa chỉ" />
      </div>
    );
  }

  if (text === searchedQuery && results !== undefined) {
    return (
      <>
        {results.length > 0 ? (
          <IonList inset>
            {results.map((result) => (
              <IonItem
                key={result.label}
                button
                detail={false}
                className="wtg-tap-target"
                onClick={() => onPick(result)}
              >
                <IonIcon slot="start" icon={locationOutline} aria-hidden="true" />
                <IonLabel className="ion-text-wrap">{result.label}</IonLabel>
              </IonItem>
            ))}
          </IonList>
        ) : (
          <p className="wtg-address-search__note">Không tìm thấy địa chỉ nào.</p>
        )}
        <p className="wtg-address-search__note">Không thấy đúng đường? Bỏ số nhà rồi tìm lại.</p>
        <p className="wtg-address-search__note">© OpenStreetMap</p>
      </>
    );
  }

  return (
    <>
      <IonList inset>
        <IonItem button detail={false} className="wtg-tap-target" onClick={() => search(text)}>
          <IonIcon slot="start" icon={searchOutline} aria-hidden="true" />
          <IonLabel className="ion-text-wrap">Tìm địa chỉ "{text}"</IonLabel>
        </IonItem>
      </IonList>
      {text === searchedQuery && hasFailed && (
        <p className="wtg-address-search__note" role="alert">
          {failureMessage}
        </p>
      )}
    </>
  );
}
