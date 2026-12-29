import { describe, expect, it } from 'vitest';
import { NetworkError } from '../../lib/errors';
import type { NextLayer, ResolvedScope } from '../place-scope/placeScope';
import { countWithoutPin, mapPanelState, type MapPanelInput } from './mapPanel';

const PINNED = { latitude: 10.7725, longitude: 106.698 };
const UNPINNED = { latitude: null, longitude: null };
const NEAR: ResolvedScope = { kind: 'near', origin: PINNED, layer: 1 };
const EVERYWHERE: ResolvedScope = { kind: 'everywhere', origin: null };
const NEXT_LAYER: NextLayer = { layer: 4, nearestMeters: 14_000 };

/** Có mạng, xem toàn bộ, hai quán đều có ghim trong khu vực gần tôi; mỗi ca chỉ ghi phần khác đi. */
function makeInput(overrides: Partial<MapPanelInput> = {}): MapPanelInput {
  return {
    connectionStatus: 'online',
    placeCount: 2,
    isPersonal: false,
    viewedCount: 2,
    loadError: null,
    scope: NEAR,
    filtered: [PINNED, PINNED],
    pinCount: 2,
    hasUnclearPin: false,
    nextLayer: null,
    ...overrides,
  };
}

/** Bảng V, mục 4.1 PLAN-Y4.md. */
describe('mapPanelState', () => {
  it('V1. chưa có dữ liệu, mất mạng', () => {
    const input = makeInput({
      placeCount: null,
      connectionStatus: 'offline',
      loadError: new NetworkError(),
    });
    expect(mapPanelState(input)).toEqual({
      kind: 'message',
      message: 'Đang offline. Chưa có dữ liệu đã lưu trên máy này.',
      offersAll: false,
    });
  });

  it('N1. chưa có dữ liệu, máy chủ nghỉ: báo ngay, có nút thử lại', () => {
    const input = makeInput({ placeCount: null, connectionStatus: 'server_down' });
    expect(mapPanelState(input)).toEqual({
      kind: 'error',
      message:
        'Máy chủ đang nghỉ. Máy này chưa lưu danh sách quán nào. App tự thử lại khi máy chủ chạy.',
    });
  });

  it.each(['server_down', 'offline'] as const)(
    'N1. đã có dữ liệu thì tình trạng %s không đổi gì',
    (connectionStatus) => {
      expect(mapPanelState(makeInput({ connectionStatus }))).toEqual({ kind: 'hidden' });
      const input = makeInput({ connectionStatus, filtered: [], pinCount: 0 });
      expect(mapPanelState(input)).toEqual(mapPanelState({ ...input, connectionStatus: 'online' }));
    },
  );

  it('V2. chưa có dữ liệu, đang tải', () => {
    expect(mapPanelState(makeInput({ placeCount: null }))).toEqual({
      kind: 'busy',
      message: 'Đang tải quán…',
    });
  });

  it('V3. chưa có dữ liệu, tải lỗi', () => {
    const input = makeInput({ placeCount: null, loadError: new NetworkError() });
    expect(mapPanelState(input)).toEqual({
      kind: 'error',
      message: 'Không có kết nối mạng, vui lòng thử lại.',
    });
  });

  it('V4. kho chưa có quán nào, kể cả khi đang tìm vị trí', () => {
    const input = makeInput({
      placeCount: 0,
      filtered: [],
      pinCount: 0,
      scope: { kind: 'locating' },
    });
    expect(mapPanelState(input)).toEqual({
      kind: 'message',
      message: 'Chưa có địa điểm nào.',
      offersAll: false,
    });
  });

  it('V5. đang tìm vị trí', () => {
    const input = makeInput({ scope: { kind: 'locating' }, pinCount: 0 });
    expect(mapPanelState(input)).toEqual({ kind: 'busy', message: 'Đang tìm vị trí…' });
  });

  it('V6. bộ lọc không khớp quán nào', () => {
    expect(mapPanelState(makeInput({ filtered: [], pinCount: 0 }))).toEqual({
      kind: 'message',
      message: 'Không có quán nào khớp bộ lọc.',
      offersAll: false,
    });
  });

  it('V7. khu vực không có quán khớp', () => {
    const input = makeInput({
      filtered: [PINNED, UNPINNED],
      pinCount: 0,
      nextLayer: NEXT_LAYER,
    });
    expect(mapPanelState(input)).toEqual({
      kind: 'places',
      title: 'Chưa có quán nào quanh đây',
      nextLayer: NEXT_LAYER,
      withoutPin: 1,
      hasUnclearPin: false,
      offersAll: false,
    });
  });

  it('V7. xem cả nước mà mọi quán đều thiếu vị trí', () => {
    const input = makeInput({ scope: EVERYWHERE, filtered: [UNPINNED, UNPINNED], pinCount: 0 });
    expect(mapPanelState(input)).toEqual({
      kind: 'places',
      title: 'Chưa có quán nào',
      nextLayer: null,
      withoutPin: 2,
      hasUnclearPin: false,
      offersAll: false,
    });
  });

  it('V8. có quán, còn quán ở xa hơn', () => {
    expect(mapPanelState(makeInput({ nextLayer: NEXT_LAYER }))).toEqual({
      kind: 'places',
      title: null,
      nextLayer: NEXT_LAYER,
      withoutPin: 0,
      hasUnclearPin: false,
      offersAll: false,
    });
  });

  it('V8. xem cả nước mà có quán thiếu vị trí', () => {
    const input = makeInput({ scope: EVERYWHERE, filtered: [PINNED, UNPINNED], pinCount: 1 });
    expect(mapPanelState(input)).toEqual({
      kind: 'places',
      title: null,
      nextLayer: null,
      withoutPin: 1,
      hasUnclearPin: false,
      offersAll: false,
    });
  });

  it('V8. không có gì để nói thì ẩn', () => {
    expect(mapPanelState(makeInput())).toEqual({ kind: 'hidden' });
  });

  it('L9. có ghim mờ thì giải thích ghim mờ, dù ngoài ra không có gì để nói', () => {
    expect(mapPanelState(makeInput({ hasUnclearPin: true }))).toEqual({
      kind: 'places',
      title: null,
      nextLayer: null,
      withoutPin: 0,
      hasUnclearPin: true,
      offersAll: false,
    });
  });

  it('L9. chỉ có quán chưa rõ, và đều ở ngoài khu vực', () => {
    const input = makeInput({ filtered: [PINNED], pinCount: 0, nextLayer: NEXT_LAYER });
    expect(mapPanelState(input)).toEqual({
      kind: 'places',
      title: 'Chưa có quán nào quanh đây',
      nextLayer: NEXT_LAYER,
      withoutPin: 0,
      hasUnclearPin: false,
      offersAll: false,
    });
  });
});

/** Đang chỉ xem quán cá nhân (P20, P21 PLAN-Y7.md). */
describe('mapPanelState khi xem Cá nhân', () => {
  it('M12. chưa có quán cá nhân nào, kể cả khi đang tìm vị trí', () => {
    const input = makeInput({
      isPersonal: true,
      viewedCount: 0,
      filtered: [],
      pinCount: 0,
      scope: { kind: 'locating' },
    });
    expect(mapPanelState(input)).toEqual({
      kind: 'message',
      message: 'Chưa có quán cá nhân nào.',
      offersAll: true,
    });
  });

  it('M12. bộ lọc không khớp quán cá nhân nào', () => {
    const input = makeInput({ isPersonal: true, filtered: [], pinCount: 0 });
    expect(mapPanelState(input)).toEqual({
      kind: 'message',
      message: 'Không có quán nào khớp bộ lọc.',
      offersAll: true,
    });
  });

  it('M12. quán cá nhân đều ở ngoài khu vực', () => {
    const input = makeInput({ isPersonal: true, pinCount: 0, nextLayer: NEXT_LAYER });
    expect(mapPanelState(input)).toEqual({
      kind: 'places',
      title: 'Chưa có quán nào quanh đây',
      nextLayer: NEXT_LAYER,
      withoutPin: 0,
      hasUnclearPin: false,
      offersAll: true,
    });
  });

  it('M12. còn ghim, kể cả chỉ còn ghim mờ, thì không mời xem toàn bộ', () => {
    const input = makeInput({ isPersonal: true, pinCount: 1, hasUnclearPin: true });
    expect(mapPanelState(input)).toMatchObject({ kind: 'places', offersAll: false });
    expect(mapPanelState(makeInput({ isPersonal: true }))).toEqual({ kind: 'hidden' });
  });

  it('M12. kho trống hoặc chưa có dữ liệu thì không mời xem toàn bộ', () => {
    const empty = makeInput({ isPersonal: true, viewedCount: 0, filtered: [], pinCount: 0 });
    expect(mapPanelState({ ...empty, placeCount: 0 })).toEqual({
      kind: 'message',
      message: 'Chưa có địa điểm nào.',
      offersAll: false,
    });
    expect(
      mapPanelState({ ...empty, placeCount: null, connectionStatus: 'offline' }),
    ).toMatchObject({ kind: 'message', offersAll: false });
    expect(mapPanelState({ ...empty, placeCount: null })).toEqual({
      kind: 'busy',
      message: 'Đang tải quán…',
    });
  });
});

describe('countWithoutPin', () => {
  it('đếm quán chưa có vị trí', () => {
    expect(countWithoutPin([PINNED, UNPINNED, UNPINNED])).toBe(2);
  });
});
