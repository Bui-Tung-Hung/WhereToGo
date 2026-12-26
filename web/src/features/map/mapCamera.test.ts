import { describe, expect, it } from 'vitest';
import type { LatLng } from '../../shared/geo/distance';
import { hexAreaOutline } from '../../shared/geo/hexLayers';
import type { ResolvedScope } from '../place-scope/placeScope';
import { cameraPoints, frameArea, toBounds } from './mapCamera';

const BEN_THANH: LatLng = { latitude: 10.7725, longitude: 106.698 };
const THU_DUC: LatLng = { latitude: 10.85, longitude: 106.77 };
const VINH: LatLng = { latitude: 18.6796, longitude: 105.6813 };

describe('cameraPoints', () => {
  it('C1. xem gần thì gồm viền lục giác và mọi người, không gồm ghim', () => {
    const points = cameraPoints(
      { kind: 'near', origin: BEN_THANH, layer: 2 },
      [VINH],
      [BEN_THANH, THU_DUC],
    );
    expect(points).toEqual([...hexAreaOutline(BEN_THANH, 2), BEN_THANH, THU_DUC]);
  });

  it('C2. xem cả tỉnh hoặc cả nước thì gồm các ghim', () => {
    const province = {
      kind: 'province',
      code: '79',
      name: 'TP. Hồ Chí Minh',
      origin: null,
    } as const;
    expect(cameraPoints(province, [BEN_THANH, THU_DUC], [])).toEqual([BEN_THANH, THU_DUC]);
    expect(cameraPoints({ kind: 'everywhere', origin: null }, [VINH], [])).toEqual([VINH]);
  });

  it('C2. không có ghim, hoặc đang tìm vị trí thì là khung Việt Nam', () => {
    const vietnam = cameraPoints({ kind: 'everywhere', origin: null }, [], []);
    const [[west, south], [east, north]] = toBounds(vietnam);
    for (const { latitude, longitude } of [BEN_THANH, VINH]) {
      expect(latitude > south && latitude < north).toBe(true);
      expect(longitude > west && longitude < east).toBe(true);
    }
    expect(cameraPoints({ kind: 'locating' }, [VINH], [])).toEqual(vietnam);
  });
});

describe('toBounds', () => {
  it('C3. một điểm thì hai góc trùng nhau', () => {
    expect(toBounds([VINH])).toEqual([
      [105.6813, 18.6796],
      [105.6813, 18.6796],
    ]);
  });

  it('C3. nhiều điểm thì là góc tây nam và đông bắc', () => {
    expect(toBounds([THU_DUC, VINH, BEN_THANH])).toEqual([
      [105.6813, 10.7725],
      [106.77, 18.6796],
    ]);
  });
});

describe('frameArea', () => {
  const near: ResolvedScope = { kind: 'near', origin: BEN_THANH, layer: 1 };
  const province: ResolvedScope = {
    kind: 'province',
    code: '79',
    name: 'TP. Hồ Chí Minh',
    origin: null,
  };

  it('C4. chỉ có viền lục giác thì chừa đều bốn phía', () => {
    expect(frameArea(near, [THU_DUC], [])).toEqual({
      bounds: toBounds(cameraPoints(near, [THU_DUC], [])),
      options: { padding: { top: 32, right: 32, bottom: 32, left: 32 }, maxZoom: 15 },
    });
  });

  it.each<[string, ResolvedScope, readonly LatLng[]]>([
    ['gần, có người đi cùng', near, [THU_DUC]],
    ['cả tỉnh', province, []],
    ['cả nước', { kind: 'everywhere', origin: null }, []],
    ['đang tìm vị trí', { kind: 'locating' }, []],
  ])('C4. %s thì chừa chỗ cho ghim, nút và dòng ghi nguồn', (_name, scope, people) => {
    expect(frameArea(scope, [VINH], people)).toEqual({
      bounds: toBounds(cameraPoints(scope, [VINH], people)),
      options: { padding: { top: 64, right: 80, bottom: 72, left: 32 }, maxZoom: 15 },
    });
  });
});
