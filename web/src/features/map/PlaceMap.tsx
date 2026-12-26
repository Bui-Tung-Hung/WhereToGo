import { IonIcon, IonSpinner } from '@ionic/react';
import { locateOutline } from 'ionicons/icons';
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { averagePoint, type LatLng } from '../../shared/geo/distance';
import { hexAreaOutline } from '../../shared/geo/hexLayers';
import { useIsPageActive } from '../../shared/hooks/useIsPageActive';
import { useKeepTouchesInside } from '../../shared/hooks/useKeepTouchesInside';
import { useOnPageOpen } from '../../shared/hooks/useOnPageOpen';
import { PersonPin } from '../group/PersonPin';
import { scopeKey, type GroupPerson, type ResolvedScope } from '../place-scope/placeScope';
import { AreaOutline } from './AreaOutline';
import { frameArea, type MapFraming } from './mapCamera';
import { MapMarker } from './MapMarker';
import { MapPointPicker } from './MapPointPicker';
import type { MapTheme } from './mapStyle';
import { PlacePin, type MapPin } from './PlacePin';
import { useMapInstance, type MapStatus, type OpenedMap } from './useMapInstance';
import './map.css';

/** Người dùng đang chấm một điểm trên bản đồ (P23 PLAN-Y4.md). */
export interface PointPicking {
  onPick: (location: LatLng) => void;
  onCancel: () => void;
}

export interface PlaceMapProps {
  theme: MapTheme;
  /** Khu vực đang hiện; quyết định viền lục giác và khung nhìn. */
  scope: ResolvedScope;
  /** Các ghim cần vẽ; giữ nguyên tham chiếu giữa các lần vẽ (`useMemo`). */
  pins: readonly MapPin[];
  /** Chỗ người dùng đang đứng; `null` thì không vẽ chấm xanh. */
  userPosition: LatLng | null;
  /** Nhóm đang hẹn nhau, rỗng khi không có; giữ nguyên tham chiếu giữa các lần vẽ. */
  people: readonly GroupPerson[];
  /** Khác `null` thì bản đồ ở chế độ chấm điểm: không bấm được ghim, không tự dời. */
  picking: PointPicking | null;
  selectedPlaceId: string | null;
  onSelect: (placeId: string) => void;
  onStatusChange: (status: MapStatus) => void;
  /** Phần nằm đè lên bản đồ. */
  children?: ReactNode;
}

/** Phần màn hình phía trên bảng thông tin nhanh (bảng mở ở mốc 0,6). */
const VISIBLE_ABOVE_SHEET = 0.4;

/** Khu vực mà bản đồ đã dời tới, để biết lúc nào phải dời tiếp. */
interface ShownArea {
  key: string;
  /** Từ lúc xem khu vực này đã từng có ghim, kể cả khi bộ lọc đang ẩn hết. */
  hadPins: boolean;
}

/**
 * Dời bản đồ khi mở trang, khi đổi khu vực, hoặc khi có ghim lần đầu mà khu vực không có lục giác; đổi bộ
 * lọc thì không dời (P16 PLAN-Y4.md). Mở trang thì dời ngay lúc trang bắt đầu hiện, không có chuyển động
 * (P36). Các lần khác mà trang đang ẩn thì chờ tới lúc hiện lại, vì lúc ẩn khung bản đồ không có kích
 * thước.
 *
 * @param isActive - `false` thì chưa dời theo khu vực, chờ tới khi `true`. Mở trang thì không xét, vì lúc
 *   đó giá trị này còn là của lần xem trước.
 */
function useFollowScope(
  opened: OpenedMap | null,
  scope: ResolvedScope,
  framing: MapFraming,
  hasPins: boolean,
  isActive: boolean,
): void {
  const shownAreaRef = useRef<ShownArea | null>(null);
  const key = scopeKey(scope);
  const isFramedByPins = scope.kind !== 'near';

  const showArea = useCallback(
    ({ map }: OpenedMap, animate: boolean): void => {
      const { clientWidth, clientHeight } = map.getContainer();
      if (clientWidth === 0 || clientHeight === 0) {
        return;
      }
      const shown = shownAreaRef.current;
      // Ghi nhớ trước khi gọi `resize()`: hàm đó luôn phát sự kiện `resize` mà `follow` đang nghe.
      shownAreaRef.current = {
        key,
        hadPins: hasPins || (shown?.key === key && shown.hadPins),
      };
      map.resize();
      map.fitBounds(framing.bounds, { ...framing.options, animate });
    },
    [key, hasPins, framing],
  );

  useOnPageOpen(() => {
    if (opened) {
      showArea(opened, false);
    }
  });

  useEffect(() => {
    if (!opened || !isActive) {
      return undefined;
    }
    const target = opened;

    function follow(): void {
      const shown = shownAreaRef.current;
      const isSameArea = shown?.key === key;
      const hasFirstPins = isFramedByPins && hasPins && !shown?.hadPins;
      if (!isSameArea || hasFirstPins) {
        showArea(target, shown !== null);
      }
    }

    follow();
    // Trang có thể đang bị ẩn mà Ionic không báo; khung có kích thước trở lại thì mới dời được.
    target.map.on('resize', follow);
    return () => {
      target.map.off('resize', follow);
    };
  }, [opened, isActive, key, isFramedByPins, hasPins, showArea]);
}

/** Đưa ghim vào giữa phần bản đồ còn thấy phía trên bảng thông tin, giữ mức phóng (P14). */
function panAboveSheet({ map }: OpenedMap, { latitude, longitude }: LatLng): void {
  const { top, bottom, height } = map.getContainer().getBoundingClientRect();
  const visibleBottom = Math.min(bottom, window.innerHeight * VISIBLE_ABOVE_SHEET);
  const offsetY = (top + visibleBottom) / 2 - (top + height / 2);
  map.panTo([longitude, latitude], { offset: [0, offsetY] });
}

/**
 * Bản đồ các quán trong khu vực đang xem: chấm xanh chỗ người dùng đứng, viền lục giác, ghim, và cả nhóm
 * kèm điểm giữa khi có (P13–P16, P23–P25 PLAN-Y4.md). Bản đồ hỏng thì báo `failed`; muốn thử lại, nơi
 * gọi đổi `key`.
 */
export function PlaceMap({
  theme,
  scope,
  pins,
  userPosition,
  people,
  picking,
  selectedPlaceId,
  onSelect,
  onStatusChange,
  children,
}: PlaceMapProps): React.JSX.Element {
  const frameRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isActive = useIsPageActive();
  useKeepTouchesInside(frameRef);

  const outline = useMemo(
    () => (scope.kind === 'near' ? hexAreaOutline(scope.origin, scope.layer) : null),
    [scope],
  );
  const middle = useMemo(() => (people.length > 1 ? averagePoint(people) : null), [people]);
  const framing = useMemo(
    () =>
      frameArea(
        scope,
        pins.map((pin) => pin.position),
        people,
      ),
    [scope, pins, people],
  );
  const { opened, status } = useMapInstance({
    containerRef,
    theme,
    initialFraming: framing,
    isActive,
  });
  useFollowScope(opened, scope, framing, pins.length > 0, isActive && picking === null);
  useEffect(() => onStatusChange(status), [status, onStatusChange]);

  function handleSelect(pin: MapPin): void {
    if (opened) {
      panAboveSheet(opened, pin.position);
    }
    onSelect(pin.placeId);
  }

  return (
    <div ref={frameRef} className="wtg-map">
      <div ref={containerRef} className="wtg-map__canvas" />
      {opened && (
        <>
          {outline && <AreaOutline map={opened.map} outline={outline} />}
          {pins.map((pin) => (
            <PlacePin
              key={pin.placeId}
              opened={opened}
              pin={pin}
              isSelected={pin.placeId === selectedPlaceId}
              isDisabled={picking !== null}
              onSelect={handleSelect}
            />
          ))}
          {userPosition && (
            <MapMarker opened={opened} position={userPosition} anchor="center">
              <span className="wtg-map-me" role="img" aria-label="Vị trí của bạn" />
            </MapMarker>
          )}
          {middle && (
            <MapMarker opened={opened} position={middle} anchor="center">
              <span className="wtg-map-middle" role="img" aria-label="Điểm giữa" />
            </MapMarker>
          )}
          {people.map((person, index) => (
            <PersonPin key={person.id} opened={opened} person={person} index={index} />
          ))}
          {picking ? (
            <MapPointPicker map={opened.map} {...picking} />
          ) : (
            <button
              type="button"
              className="wtg-map-button wtg-map__recenter"
              aria-label="Về khu vực đang xem"
              onClick={() => opened.map.fitBounds(framing.bounds, framing.options)}
            >
              <IonIcon icon={locateOutline} aria-hidden="true" />
            </button>
          )}
        </>
      )}
      {status === 'loading' && (
        <div className="wtg-map__loading" role="status">
          <IonSpinner aria-hidden="true" />
          Đang mở bản đồ
        </div>
      )}
      {children}
    </div>
  );
}
