import { useState } from 'react';
import { holdScope, type ResolvedScope } from './placeScope';
import { usePlaceScope } from './usePlaceScope';

/**
 * Khu vực để hiện ở trang không muốn bị dựng lại giữa chừng: đang hiện quán cả nước mà app tìm lại vị
 * trí thì giữ nguyên cho tới khi có vị trí (P42 PLAN-Y2.md, P18 PLAN-Y4.md).
 */
export function useHeldScope(): ResolvedScope {
  const { scope: sharedScope } = usePlaceScope();
  const [shownScope, setShownScope] = useState(sharedScope);
  const scope = holdScope(shownScope, sharedScope);
  if (scope !== shownScope) {
    setShownScope(scope);
  }
  return scope;
}
