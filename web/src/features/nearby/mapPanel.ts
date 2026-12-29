import { toUserMessage } from '../../lib/errors';
import type { ConnectionStatus } from '../connection/checkConnection';
import { NO_SAVED_PLACES_TEXT, NO_SAVED_PLACES_TITLE } from '../connection/connectionText';
import { NO_PERSONAL_TITLE } from '../personal-view/personalText';
import {
  emptyScopeTitle,
  locationOf,
  type NextLayer,
  type ResolvedScope,
} from '../place-scope/placeScope';
import type { Place } from '../places/types';

type Locatable = Pick<Place, 'latitude' | 'longitude'>;

export interface MapPanelInput {
  connectionStatus: ConnectionStatus;
  /** Số quán trong kho; `null` khi chưa có dữ liệu. */
  placeCount: number | null;
  /** Đang chỉ xem quán cá nhân. */
  isPersonal: boolean;
  /** Số quán theo lựa chọn Toàn bộ / Cá nhân, chưa xét nhóm, bộ lọc và khu vực. */
  viewedCount: number;
  /** Lỗi của lần tải gần nhất, `null` khi không lỗi; chỉ xét khi chưa có dữ liệu. */
  loadError: unknown;
  scope: ResolvedScope;
  /** Các quán khớp và chưa rõ, chưa xét khu vực. */
  filtered: readonly Locatable[];
  /** Số ghim đang hiện trên bản đồ, tính cả ghim mờ. */
  pinCount: number;
  /** Có ghim mờ (quán chưa rõ) trên bản đồ không. */
  hasUnclearPin: boolean;
  nextLayer: NextLayer | null;
}

/** Nội dung phần dưới bản đồ. */
export type MapPanelState =
  | { kind: 'hidden' }
  | { kind: 'busy'; message: string }
  | { kind: 'message'; message: string; offersAll: boolean }
  | { kind: 'error'; message: string }
  | {
      kind: 'places';
      /** Chỉ có khi khu vực không có quán nào. */
      title: string | null;
      nextLayer: NextLayer | null;
      /** Số quán khớp hoặc chưa rõ mà chưa có vị trí, nên không có ghim. */
      withoutPin: number;
      /** Phải giải thích ghim mờ (P29 PLAN-Y8.md). */
      hasUnclearPin: boolean;
      /** Bản đồ trống vì đang chỉ xem quán cá nhân: phải có nút "Xem toàn bộ" (P21 PLAN-Y7.md). */
      offersAll: boolean;
    };

/** Số quán chưa có vị trí nên không vẽ được ghim. */
export function countWithoutPin(places: readonly Locatable[]): number {
  return places.filter((place) => locationOf(place) === null).length;
}

/**
 * Chọn câu và nút cho phần dưới bản đồ (P17 và bảng V ở mục 4.1 PLAN-Y4.md). Máy chủ nghỉ mà chưa có dữ liệu
 * thì báo ngay, không chờ lần tải đang dở (P33 PLAN-Y11.md). Đang xem "Cá nhân" mà bản đồ không có ghim nào,
 * kể cả ghim mờ, thì mời xem toàn bộ (P20, P21 PLAN-Y7.md).
 */
export function mapPanelState({
  connectionStatus,
  placeCount,
  isPersonal,
  viewedCount,
  loadError,
  scope,
  filtered,
  pinCount,
  hasUnclearPin,
  nextLayer,
}: MapPanelInput): MapPanelState {
  if (placeCount === null) {
    if (connectionStatus === 'offline') {
      return {
        kind: 'message',
        message: 'Đang offline. Chưa có dữ liệu đã lưu trên máy này.',
        offersAll: false,
      };
    }
    if (connectionStatus === 'server_down') {
      return { kind: 'error', message: `${NO_SAVED_PLACES_TITLE}. ${NO_SAVED_PLACES_TEXT}` };
    }
    return loadError === null
      ? { kind: 'busy', message: 'Đang tải quán…' }
      : { kind: 'error', message: toUserMessage(loadError) };
  }
  if (placeCount === 0) {
    return { kind: 'message', message: 'Chưa có địa điểm nào.', offersAll: false };
  }
  if (isPersonal && viewedCount === 0) {
    return { kind: 'message', message: `${NO_PERSONAL_TITLE}.`, offersAll: true };
  }
  if (scope.kind === 'locating') {
    return { kind: 'busy', message: 'Đang tìm vị trí…' };
  }
  if (filtered.length === 0) {
    return { kind: 'message', message: 'Không có quán nào khớp bộ lọc.', offersAll: isPersonal };
  }

  const withoutPin = countWithoutPin(filtered);
  if (pinCount > 0 && nextLayer === null && withoutPin === 0 && !hasUnclearPin) {
    return { kind: 'hidden' };
  }
  const title = pinCount === 0 ? emptyScopeTitle(scope) : null;
  const offersAll = isPersonal && pinCount === 0;
  return { kind: 'places', title, nextLayer, withoutPin, hasUnclearPin, offersAll };
}
