import { useIonViewDidEnter, useIonViewDidLeave } from '@ionic/react';
import { useState, useSyncExternalStore } from 'react';

function subscribeToVisibility(onChange: () => void): () => void {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}

function isAppVisible(): boolean {
  return document.visibilityState === 'visible';
}

/**
 * `true` khi người dùng đang nhìn thấy trang: app đang hiện và trang không nằm dưới trang khác. Dùng
 * trong component nằm bên trong một `IonPage`; lúc đầu coi trang là đang mở.
 *
 * Dùng `useIonViewDidLeave` để trang chỉ bị coi là đóng khi đã rời hẳn.
 */
export function useIsPageActive(): boolean {
  const [isPageOpen, setIsPageOpen] = useState(true);
  useIonViewDidEnter(() => setIsPageOpen(true));
  useIonViewDidLeave(() => setIsPageOpen(false));
  const isVisible = useSyncExternalStore(subscribeToVisibility, isAppVisible);
  return isPageOpen && isVisible;
}
