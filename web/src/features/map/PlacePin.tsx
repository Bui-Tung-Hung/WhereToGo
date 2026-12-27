import { IonIcon } from '@ionic/react';
import type { LatLng } from '../../shared/geo/distance';
import { MapMarker } from './MapMarker';
import type { OpenedMap } from './useMapInstance';

/** Một quán trên bản đồ. */
export interface MapPin {
  placeId: string;
  name: string;
  /** Icon ionicons của nhóm đầu tiên (P13 PLAN-Y4.md). */
  icon: string;
  position: LatLng;
  /** Quán chưa ghi đủ thông tin đang lọc: ghim mờ, nằm dưới ghim khác (P29 PLAN-Y8.md). */
  isUnclear: boolean;
}

export interface PlacePinProps {
  opened: OpenedMap;
  pin: MapPin;
  isSelected: boolean;
  /** Đang chấm điểm trên bản đồ thì ghim chỉ để nhìn (P23). */
  isDisabled: boolean;
  onSelect: (pin: MapPin) => void;
}

/** Lớp CSS theo trạng thái của ghim; ghim mờ đang được chọn thì hiện rõ như ghim khác. */
function pinClassName(pin: MapPin, isSelected: boolean): string {
  if (isSelected) {
    return 'wtg-map-pin wtg-map-pin--selected';
  }
  return pin.isUnclear ? 'wtg-map-pin wtg-map-pin--unclear' : 'wtg-map-pin';
}

/** Ghim quán: bấm được, đầu nhọn chỉ đúng vị trí quán; ghim đang chọn to hơn và nằm trên. */
export function PlacePin({
  opened,
  pin,
  isSelected,
  isDisabled,
  onSelect,
}: PlacePinProps): React.JSX.Element {
  return (
    <MapMarker opened={opened} position={pin.position} anchor="bottom" isRaised={isSelected}>
      <button
        type="button"
        className={pinClassName(pin, isSelected)}
        aria-label={pin.isUnclear ? `${pin.name} (chưa rõ)` : pin.name}
        disabled={isDisabled}
        onClick={() => onSelect(pin)}
      >
        <span className="wtg-map-pin__head">
          <IonIcon icon={pin.icon} aria-hidden="true" />
        </span>
      </button>
    </MapMarker>
  );
}
