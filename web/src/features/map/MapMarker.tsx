import type { PositionAnchor } from 'maplibre-gl';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { LatLng } from '../../shared/geo/distance';
import type { OpenedMap } from './useMapInstance';

export interface MapMarkerProps {
  opened: OpenedMap;
  position: LatLng;
  /** Điểm của nội dung nằm đúng ở `position`; chỉ đọc ở lần vẽ đầu. */
  anchor: PositionAnchor;
  /** Nằm trên các nội dung khác khi chồng lên nhau. */
  isRaised?: boolean;
  children: ReactNode;
}

const RAISED_CLASS = 'wtg-map-marker--raised';

/** Gắn nội dung React vào một toạ độ trên bản đồ; nội dung đi theo khi bản đồ di chuyển. */
export function MapMarker({
  opened: { map, library },
  position: { latitude, longitude },
  anchor,
  isRaised = false,
  children,
}: MapMarkerProps): React.JSX.Element {
  const [marker] = useState(
    () => new library.Marker({ element: document.createElement('div'), anchor }),
  );

  // Phải có toạ độ trước khi gắn vào bản đồ, nên effect này đứng trước.
  useEffect(() => {
    marker.setLngLat([longitude, latitude]);
  }, [marker, latitude, longitude]);

  useEffect(() => {
    marker.addTo(map);
    return () => {
      marker.remove();
    };
  }, [marker, map]);

  useEffect(() => {
    if (!isRaised) {
      return undefined;
    }
    marker.addClassName(RAISED_CLASS);
    return () => marker.removeClassName(RAISED_CLASS);
  }, [marker, isRaised]);

  return createPortal(children, marker.getElement());
}
