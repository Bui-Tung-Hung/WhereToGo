import type { Map as MapLibreMap } from 'maplibre-gl';
import type { LatLng } from '../../shared/geo/distance';

export interface MapPointPickerProps {
  map: MapLibreMap;
  onPick: (location: LatLng) => void;
  onCancel: () => void;
}

/**
 * Chấm một điểm trên bản đồ (P23 PLAN-Y4.md): dấu ngắm đứng yên giữa bản đồ, người dùng kéo bản đồ để
 * đưa đúng chỗ vào dấu ngắm rồi bấm "Đặt ở đây".
 */
export function MapPointPicker({ map, onPick, onCancel }: MapPointPickerProps): React.JSX.Element {
  function handlePick(): void {
    const { lat, lng } = map.getCenter();
    onPick({ latitude: lat, longitude: lng });
  }

  return (
    <>
      <p className="wtg-map-picker__hint" role="status">
        Kéo bản đồ để đưa dấu ngắm tới đúng chỗ
      </p>
      <span className="wtg-map-picker__sight" aria-hidden="true" />
      <div className="wtg-map-picker__actions">
        <button type="button" className="wtg-map-button" onClick={onCancel}>
          Huỷ
        </button>
        <button
          type="button"
          className="wtg-map-button wtg-map-button--primary"
          onClick={handlePick}
        >
          Đặt ở đây
        </button>
      </div>
    </>
  );
}
