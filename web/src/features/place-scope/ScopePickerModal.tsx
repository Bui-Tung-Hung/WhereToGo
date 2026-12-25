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
  IonSpinner,
  IonTitle,
  IonToolbar,
  type SearchbarCustomEvent,
} from '@ionic/react';
import { checkmarkOutline } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import { submitOnEnter } from '../../shared/keyboard/submitOnEnter';
import { normalizeVi } from '../../shared/text/viNormalize';
import { AddressSearchResults } from '../address-search/AddressSearchResults';
import { useAddressSearch } from '../address-search/useAddressSearch';
import { findProvince, sortProvincesForPicker } from '../provinces/provinceIndex';
import { scopeOrigin, type ScopeRange } from './placeScope';
import { usePlaceScope } from './usePlaceScope';

export interface ScopePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface OptionItemProps {
  label: string;
  /** Dòng phụ nhỏ dưới nhãn. */
  note?: string;
  selected?: boolean;
  onSelect: () => void;
}

/** Một dòng chọn được trong bảng, có dấu ✓ khi đang chọn. */
function OptionItem({
  label,
  note,
  selected = false,
  onSelect,
}: OptionItemProps): React.JSX.Element {
  return (
    <IonItem
      button
      detail={false}
      className="wtg-tap-target"
      aria-current={selected ? 'true' : undefined}
      onClick={onSelect}
    >
      <IonLabel>
        {label}
        {note !== undefined && <p className="wtg-scope-note">{note}</p>}
      </IonLabel>
      {selected && <IonIcon slot="end" icon={checkmarkOutline} aria-label="Đang chọn" />}
    </IonItem>
  );
}

/**
 * Bảng "Chọn nơi xem" (P27–P30 PLAN-Y2.md): đổi độ rộng, về vị trí của tôi, tìm một địa chỉ, hoặc
 * chọn một trong 63 tỉnh/thành cũ. Chọn xong là đóng.
 *
 * Dùng `IonModal` toàn màn hình thay vì bảng trượt để bàn phím iPhone không che danh sách.
 */
export function ScopePickerModal({ isOpen, onClose }: ScopePickerModalProps): React.JSX.Element {
  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Chọn nơi xem</IonTitle>
          <IonButtons slot="end">
            <IonButton className="wtg-tap-target" onClick={onClose}>
              Đóng
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <ScopePickerContent onClose={onClose} />
      </IonContent>
    </IonModal>
  );
}

/** Nội dung bảng, tách riêng để ô tìm luôn trống mỗi lần mở (Ionic gỡ nội dung khi modal đóng). */
function ScopePickerContent({
  onClose,
}: Pick<ScopePickerModalProps, 'onClose'>): React.JSX.Element {
  const { choice, scope, provinces, locationProblem, chooseCenter, chooseRange, requestLocation } =
    usePlaceScope();
  const [query, setQuery] = useState('');
  const addressSearch = useAddressSearch();
  const { center } = choice;

  const sortedProvinces = useMemo(() => sortProvincesForPicker(provinces ?? []), [provinces]);
  const normalizedQuery = normalizeVi(query);
  const matchingProvinces = sortedProvinces.filter((province) =>
    normalizeVi(province.name).includes(normalizedQuery),
  );

  const origin = scopeOrigin(scope);
  const provinceName =
    scope.kind === 'province'
      ? scope.name
      : origin && provinces
        ? (findProvince(provinces, origin)?.name ?? null)
        : null;
  const isNear = choice.range === 'near' && scope.kind !== 'everywhere';

  /** Lấy vị trí nếu lựa chọn mới cần mà chưa có. */
  function ensureLocation(): void {
    if (locationProblem !== null) {
      void requestLocation();
    }
  }

  function handleRange(range: ScopeRange): void {
    chooseRange(range);
    if (range === 'near' && center.kind === 'me') {
      ensureLocation();
    }
    onClose();
  }

  function handleMyLocation(): void {
    chooseCenter({ kind: 'me' });
    ensureLocation();
    onClose();
  }

  return (
    <>
      <IonList inset>
        {center.kind !== 'province' && (
          <OptionItem
            label={center.kind === 'me' ? 'Chỉ hiện các quán gần tôi' : 'Chỉ hiện các quán gần đó'}
            selected={isNear}
            onSelect={() => handleRange('near')}
          />
        )}
        <OptionItem
          label="Hiện tất cả quán"
          note={provinceName === null ? 'Cả nước' : `Trong ${provinceName}`}
          selected={!isNear}
          onSelect={() => handleRange('province')}
        />
        {center.kind !== 'me' && (
          <OptionItem label="Về vị trí của tôi" onSelect={handleMyLocation} />
        )}
      </IonList>

      <IonSearchbar
        placeholder="Tìm tỉnh, thành hoặc địa chỉ"
        enterkeyhint="search"
        value={query}
        onIonInput={(event: SearchbarCustomEvent) => setQuery(event.detail.value ?? '')}
        onKeyDown={submitOnEnter(() => addressSearch.search(query))}
      />
      <AddressSearchResults
        query={query}
        addressSearch={addressSearch}
        failureMessage="Chưa tìm được địa chỉ lúc này. Thử lại sau, hoặc chọn tỉnh, thành."
        onPick={({ shortLabel, latitude, longitude }) => {
          chooseCenter({ kind: 'spot', label: shortLabel, latitude, longitude });
          onClose();
        }}
      />
      {provinces === null ? (
        <div className="wtg-location-spinner">
          <IonSpinner aria-label="Đang tải danh sách tỉnh, thành" />
        </div>
      ) : provinces.length === 0 ? (
        <IonList inset>
          <IonItem lines="none">
            <IonLabel color="medium">Chưa tải được danh sách tỉnh, thành.</IonLabel>
          </IonItem>
        </IonList>
      ) : (
        <IonList inset>
          {matchingProvinces.map(({ code, name }) => (
            <OptionItem
              key={code}
              label={name}
              selected={center.kind === 'province' && center.code === code}
              onSelect={() => {
                chooseCenter({ kind: 'province', code, name });
                onClose();
              }}
            />
          ))}
        </IonList>
      )}
    </>
  );
}
