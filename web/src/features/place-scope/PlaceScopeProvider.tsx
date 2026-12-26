import { useIonAlert } from '@ionic/react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LocationError } from '../../lib/errors';
import type { LatLng } from '../../shared/geo/distance';
import { useAuth } from '../auth/useAuth';
import { LOCATION_PERMISSION_STEPS, queryLocationPermission } from '../location/geolocation';
import {
  readLocationConsent,
  saveLocationConsent,
  type LocationConsent,
} from '../location/locationConsent';
import { useCurrentPosition } from '../location/useCurrentPosition';
import { useProvinces } from '../provinces/useProvinces';
import { LocationIntro } from './LocationIntro';
import {
  chooseCenter,
  chooseGroup,
  chooseNearMe,
  chooseRange,
  DEFAULT_SCOPE_CHOICE,
  resolveScope,
  shouldMoveOrigin,
  type ScopeChoice,
} from './placeScope';
import {
  PlaceScopeContext,
  type LocationProblem,
  type PlaceScopeContextValue,
} from './placeScopeContext';
import { ScopePickerModal } from './ScopePickerModal';

export interface PlaceScopeProviderProps {
  children: ReactNode;
}

/** Lựa chọn kèm tài khoản đã chọn: đổi tài khoản hoặc đăng xuất thì lựa chọn cũ hết hiệu lực (P2). */
interface OwnedChoice {
  userId: string | null;
  choice: ScopeChoice;
}

/**
 * Giữ khu vực đang xem cho cả app (P1, P2, P6): lựa chọn của người dùng, vị trí thiết bị và dữ liệu
 * tỉnh/thành, tất cả tính trên máy (P17). Vẽ luôn màn giải thích vị trí (P11) và bảng "Chọn nơi
 * xem" (P27) để cả app chỉ có một bản.
 *
 * Chỉ lấy vị trí khi đã đăng nhập và người dùng đã bật vị trí (hoặc quyền đã được cấp sẵn), nên hộp
 * hỏi quyền không tự bật lên trước khi người dùng đọc màn giải thích.
 */
export function PlaceScopeProvider({ children }: PlaceScopeProviderProps): React.JSX.Element {
  const { user, status: authStatus } = useAuth();
  const userId = user?.id ?? null;
  const isSignedIn = authStatus === 'signed_in';
  const [presentAlert] = useIonAlert();

  const [ownedChoice, setOwnedChoice] = useState<OwnedChoice>({
    userId,
    choice: DEFAULT_SCOPE_CHOICE,
  });
  const choice = ownedChoice.userId === userId ? ownedChoice.choice : DEFAULT_SCOPE_CHOICE;
  const updateChoice = useCallback(
    (change: (current: ScopeChoice) => ScopeChoice): void => {
      setOwnedChoice((current) => ({
        userId,
        choice: change(current.userId === userId ? current.choice : DEFAULT_SCOPE_CHOICE),
      }));
    },
    [userId],
  );

  const [consent, setConsent] = useState<LocationConsent | null>(() => readLocationConsent());
  const [permission, setPermission] = useState<PermissionState | null>(null);
  useEffect(() => {
    let active = true;
    void queryLocationPermission().then((state) => {
      if (active) {
        setPermission(state);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const answerConsent = useCallback((answer: LocationConsent): void => {
    saveLocationConsent(answer);
    setConsent(answer);
  }, []);

  const shouldLocate =
    isSignedIn && permission !== null && (consent === 'accepted' || permission === 'granted');
  const {
    position,
    error: locationError,
    status: locationStatus,
    refresh,
    refreshIfStale,
  } = useCurrentPosition(shouldLocate);
  const isDenied = locationError?.code === 'denied';

  // Bị từ chối quyền thì lần mở app sau không tự hỏi lại, chỉ còn dòng nhắc (P12).
  useEffect(() => {
    if (isDenied) {
      saveLocationConsent('declined');
    }
  }, [isDenied]);

  useEffect(() => {
    if (!shouldLocate || isDenied) {
      return;
    }
    function handleVisibilityChange(): void {
      if (document.visibilityState === 'visible') {
        refreshIfStale();
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [shouldLocate, isDenied, refreshIfStale]);

  // Tâm khu vực chỉ đi theo khi người dùng đã đi đủ xa (P15), để danh sách không nhảy lung tung.
  const [origin, setOrigin] = useState<LatLng | null>(null);
  if (position && shouldMoveOrigin(origin, position)) {
    setOrigin({ latitude: position.latitude, longitude: position.longitude });
  }

  const isLocating =
    isSignedIn &&
    (permission === null ||
      locationStatus === 'loading' ||
      (shouldLocate && locationStatus === 'idle'));

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const needsProvinces = isPickerOpen || choice.range === 'province';
  const provinces = useProvinces(needsProvinces);

  const scope = useMemo(
    () => resolveScope(choice, { origin, isLocating }, provinces),
    [choice, origin, isLocating, provinces],
  );

  const requestLocation = useCallback(async (): Promise<LatLng | null> => {
    answerConsent('accepted');
    const result = await refresh();
    if (!(result instanceof LocationError)) {
      return result;
    }
    if (result.code === 'denied') {
      await presentAlert({
        header: 'Chưa có quyền vị trí',
        message: LOCATION_PERMISSION_STEPS,
        buttons: ['Đã hiểu'],
      });
    }
    return null;
  }, [answerConsent, refresh, presentAlert]);

  const refreshPosition = useCallback((): void => {
    if (shouldLocate && !isDenied) {
      void refresh();
    }
  }, [shouldLocate, isDenied, refresh]);

  let locationProblem: LocationProblem | null = null;
  if (origin === null && !isLocating) {
    locationProblem = isDenied ? 'denied' : locationStatus === 'error' ? 'failed' : 'off';
  }

  const value = useMemo<PlaceScopeContextValue>(
    () => ({
      choice,
      scope,
      provinces,
      position,
      locationProblem,
      chooseCenter: (center) => updateChoice(() => chooseCenter(center)),
      chooseRange: (range) => updateChoice((current) => chooseRange(current, range)),
      chooseGroup: (people) => updateChoice(() => chooseGroup(people)),
      chooseNearMe: () => updateChoice(chooseNearMe),
      expandTo: (layer) => updateChoice((current) => ({ ...current, layer })),
      refreshPosition,
      requestLocation,
      openPicker: () => setIsPickerOpen(true),
    }),
    [
      choice,
      scope,
      provinces,
      position,
      locationProblem,
      updateChoice,
      refreshPosition,
      requestLocation,
    ],
  );

  return (
    <PlaceScopeContext.Provider value={value}>
      {children}
      <LocationIntro
        isOpen={isSignedIn && permission === 'prompt' && consent === null}
        onAccept={() => {
          answerConsent('accepted');
          void refresh();
        }}
        onDecline={() => answerConsent('declined')}
      />
      <ScopePickerModal isOpen={isPickerOpen} onClose={() => setIsPickerOpen(false)} />
    </PlaceScopeContext.Provider>
  );
}
