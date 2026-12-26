import { describe, expect, it } from 'vitest';
import { averagePoint, type LatLng } from '../../shared/geo/distance';
import { parseProvinces } from '../provinces/provinceIndex';
import rawProvinces from '../provinces/provinces.generated.json?raw';
import {
  chooseCenter,
  chooseGroup,
  chooseNearMe,
  chooseRange,
  DEFAULT_SCOPE_CHOICE,
  findNextLayer,
  holdScope,
  resolveScope,
  scopeKey,
  scopeLabel,
  shouldMoveOrigin,
  splitByScope,
  type GroupPerson,
  type ResolvedScope,
  type ScopeChoice,
} from './placeScope';

const provinces = parseProvinces(rawProvinces);

const BEN_THANH: LatLng = { latitude: 10.7725, longitude: 106.698 };
const VINH: LatLng = { latitude: 18.6796, longitude: 105.6813 };
const BANGKOK: LatLng = { latitude: 13.7563, longitude: 100.5018 };
const METERS_PER_DEGREE = 111_195;

const IDLE = { origin: null, isLocating: false };
const WHOLE_PROVINCE = chooseRange(DEFAULT_SCOPE_CHOICE, 'province');
const NGHE_AN = chooseCenter({ kind: 'province', code: '40', name: 'Nghệ An' });
const SPOT = chooseCenter({ kind: 'spot', label: 'Đường Nguyễn Văn Linh', ...BEN_THANH });

/** Điểm cách `origin` một đoạn `meters` về hướng bắc. */
function north(origin: LatLng, meters: number): LatLng {
  return { ...origin, latitude: origin.latitude + meters / METERS_PER_DEGREE };
}

function resolveAt(choice: ScopeChoice, origin: LatLng | null): ResolvedScope {
  return resolveScope(choice, { origin, isLocating: false }, provinces);
}

const THU_DUC: LatLng = { latitude: 10.85, longitude: 106.77 };
const ME: GroupPerson = { id: 'me', isMe: true, label: 'Vị trí lúc thêm', ...BEN_THANH };
const AN: GroupPerson = { id: 'an', isMe: false, label: 'Đường Võ Văn Ngân', ...THU_DUC };
const BINH: GroupPerson = {
  id: 'binh',
  isMe: false,
  label: 'Toạ độ đã dán',
  ...north(THU_DUC, 900),
};

const NO_LOCATION = { id: 'chua-co-vi-tri', latitude: null, longitude: null };

describe('resolveScope', () => {
  it('R1: đang tìm, chưa có vị trí cũ thì chờ', () => {
    expect(resolveScope(DEFAULT_SCOPE_CHOICE, { origin: null, isLocating: true }, null)).toEqual({
      kind: 'locating',
    });
  });

  it('R2: đang tìm lại mà có vị trí cũ thì theo vị trí cũ', () => {
    expect(resolveScope(DEFAULT_SCOPE_CHOICE, { origin: VINH, isLocating: true }, null)).toEqual({
      kind: 'near',
      origin: VINH,
      layer: 1,
    });
  });

  it('R3: không có vị trí thì là cả nước', () => {
    expect(resolveScope(DEFAULT_SCOPE_CHOICE, IDLE, null)).toEqual({
      kind: 'everywhere',
      origin: null,
    });
  });

  it('R4: cả tỉnh/thành theo chỗ đang đứng', () => {
    expect(resolveAt(WHOLE_PROVINCE, VINH)).toMatchObject({ kind: 'province', name: 'Nghệ An' });
    expect(resolveAt(WHOLE_PROVINCE, BANGKOK)).toEqual({ kind: 'everywhere', origin: BANGKOK });
    const atVinh = { origin: VINH, isLocating: false };
    expect(resolveScope(WHOLE_PROVINCE, atVinh, null)).toEqual({ kind: 'locating' });
    expect(resolveScope(WHOLE_PROVINCE, atVinh, [])).toEqual({ kind: 'everywhere', origin: VINH });
  });

  it('R5: tâm là địa chỉ thì không cần vị trí người dùng', () => {
    expect(resolveScope(SPOT, IDLE, null)).toEqual({ kind: 'near', origin: BEN_THANH, layer: 1 });
  });

  it('R6: chọn một tỉnh/thành thì xem cả tỉnh/thành đó, không có tâm', () => {
    expect(resolveAt(NGHE_AN, BEN_THANH)).toEqual({
      kind: 'province',
      code: '40',
      name: 'Nghệ An',
      origin: null,
    });
  });
});

describe('holdScope', () => {
  const locating: ResolvedScope = { kind: 'locating' };
  const everywhere: ResolvedScope = { kind: 'everywhere', origin: null };

  it('S1: đang hiện cả nước mà app tìm lại vị trí thì giữ nguyên', () => {
    expect(holdScope(everywhere, locating)).toBe(everywhere);
  });

  it('S2: đang hiện cả nước mà đã có khu vực mới thì đổi', () => {
    const near = resolveAt(DEFAULT_SCOPE_CHOICE, VINH);
    const province = resolveAt(NGHE_AN, null);
    expect(holdScope(everywhere, near)).toBe(near);
    expect(holdScope(everywhere, province)).toBe(province);
  });

  it('S3: đang hiện gần tôi, một tỉnh/thành hoặc đang chờ thì vẫn chờ', () => {
    expect(holdScope(resolveAt(DEFAULT_SCOPE_CHOICE, VINH), locating)).toBe(locating);
    expect(holdScope(resolveAt(NGHE_AN, null), locating)).toBe(locating);
    expect(holdScope(locating, locating)).toBe(locating);
  });
});

describe('đổi lựa chọn', () => {
  it('đổi tâm hoặc đổi độ rộng đều về lớp đầu', () => {
    const widened: ScopeChoice = { ...DEFAULT_SCOPE_CHOICE, layer: 4 };
    expect(chooseRange(widened, 'near').layer).toBe(1);
    expect(chooseCenter({ kind: 'me' })).toEqual(DEFAULT_SCOPE_CHOICE);
  });

  it('bấm thẻ Gần tôi: đang gần tôi thì giữ số km, không thì về 3 km (P20)', () => {
    const widened: ScopeChoice = { ...DEFAULT_SCOPE_CHOICE, layer: 4 };
    expect(chooseNearMe(widened)).toBe(widened);
    expect(chooseNearMe(NGHE_AN)).toEqual(DEFAULT_SCOPE_CHOICE);
    expect(chooseNearMe(WHOLE_PROVINCE)).toEqual(DEFAULT_SCOPE_CHOICE);
  });
});

describe('nhóm (PLAN-Y4.md)', () => {
  const trio = chooseGroup([ME, AN, BINH]);

  it('N1: ba người thì tâm là nhóm, gần, 3 km', () => {
    expect(trio).toEqual({
      center: { kind: 'group', people: [ME, AN, BINH] },
      range: 'near',
      layer: 1,
    });
  });

  it('N2: chỉ còn tôi, hoặc không còn ai thì về gần tôi', () => {
    expect(chooseGroup([ME])).toEqual(DEFAULT_SCOPE_CHOICE);
    expect(chooseGroup([])).toEqual(DEFAULT_SCOPE_CHOICE);
  });

  it('N3: còn một người khác thì là nhóm một người', () => {
    expect(chooseGroup([AN]).center).toEqual({ kind: 'group', people: [AN] });
  });

  it('N4: chưa có vị trí của tôi vẫn ra gần, quanh điểm giữa', () => {
    expect(resolveScope(trio, IDLE, null)).toEqual({
      kind: 'near',
      origin: averagePoint([ME, AN, BINH]),
      layer: 1,
    });
  });

  it('N5: chữ trên thanh khu vực', () => {
    const labelOf = (choice: ScopeChoice): string => scopeLabel(choice, resolveAt(choice, null));
    expect(labelOf(trio)).toBe('Giữa 3 người · 3 km');
    expect(labelOf({ ...trio, layer: 2 })).toBe('Giữa 3 người · 8 km');
    expect(labelOf(chooseRange(trio, 'province'))).toBe('Giữa 3 người · cả TP. Hồ Chí Minh');
    const abroad = chooseRange(
      chooseGroup([
        { ...AN, ...BANGKOK },
        { ...BINH, ...BANGKOK },
      ]),
      'province',
    );
    expect(labelOf(abroad)).toBe('Giữa 2 người · cả nước');
    expect(labelOf(chooseGroup([AN]))).toBe('Gần Người 1 · 3 km');
  });

  it('N6: bấm thẻ Gần tôi thì giữ nhóm, đang xem cả tỉnh thì về 3 km', () => {
    const widened: ScopeChoice = { ...trio, layer: 2 };
    expect(chooseNearMe(widened)).toBe(widened);
    expect(chooseNearMe(chooseRange(trio, 'province'))).toEqual(trio);
    expect(chooseNearMe(SPOT)).toEqual(DEFAULT_SCOPE_CHOICE);
  });

  it('N7: thêm một người thì khoá đổi', () => {
    const duo = chooseGroup([ME, AN]);
    expect(scopeKey(resolveAt(trio, null))).not.toBe(scopeKey(resolveAt(duo, null)));
  });
});

describe('splitByScope', () => {
  const near = { id: 'gan', ...north(BEN_THANH, 1000) };
  const sameProvince = { id: 'cung-tinh', latitude: 10.8662, longitude: 106.803 };
  const far = { id: 'xa', ...VINH };
  const places = [near, sameProvince, far, NO_LOCATION];

  function idsOf(scope: ResolvedScope): string[][] {
    const { inside, outside, withoutLocation } = splitByScope(places, scope, provinces);
    return [inside, outside, withoutLocation].map((group) => group.map((place) => place.id));
  }

  it('R7: gần thì chia ba phần, quán chưa có vị trí bị ẩn', () => {
    expect(idsOf({ kind: 'near', origin: BEN_THANH, layer: 1 })).toEqual([
      ['gan'],
      ['cung-tinh', 'xa'],
      ['chua-co-vi-tri'],
    ]);
  });

  it('R8: cả tỉnh/thành thì quán chưa có vị trí vẫn hiện', () => {
    expect(idsOf(resolveAt(WHOLE_PROVINCE, BEN_THANH))).toEqual([
      ['gan', 'cung-tinh', 'chua-co-vi-tri'],
      ['xa'],
      [],
    ]);
  });

  it('R9: cả nước thì tất cả ở trong; đang chờ vị trí thì chưa có gì', () => {
    expect(idsOf({ kind: 'everywhere', origin: null })).toEqual([
      ['gan', 'cung-tinh', 'xa', 'chua-co-vi-tri'],
      [],
      [],
    ]);
    expect(idsOf({ kind: 'locating' })).toEqual([[], [], []]);
  });
});

describe('findNextLayer', () => {
  it('R10: không còn quán ngoài thì null', () => {
    expect(findNextLayer([], BEN_THANH)).toBeNull();
    expect(findNextLayer([NO_LOCATION], BEN_THANH)).toBeNull();
  });

  it('R10: lấy lớp gần nhất và quán gần nhất trong lớp đó', () => {
    const layer3Far = north(BEN_THANH, 10_000);
    const layer3Near = north(BEN_THANH, 9000);
    const layer5 = north(BEN_THANH, 18_500);
    const next = findNextLayer([layer5, layer3Far, layer3Near], BEN_THANH);
    expect(next?.layer).toBe(3);
    expect(Math.round((next?.nearestMeters ?? 0) / 100)).toBe(90);
  });
});

describe('scopeLabel', () => {
  it('R11: đúng các câu của P3', () => {
    expect(scopeLabel(DEFAULT_SCOPE_CHOICE, { kind: 'locating' })).toBe('Đang tìm vị trí…');
    expect(scopeLabel(DEFAULT_SCOPE_CHOICE, resolveAt(DEFAULT_SCOPE_CHOICE, VINH))).toBe(
      'Gần tôi · 3 km',
    );
    expect(scopeLabel(SPOT, resolveAt(SPOT, null))).toBe('Gần Đường Nguyễn Văn Linh · 3 km');
    expect(scopeLabel(WHOLE_PROVINCE, resolveAt(WHOLE_PROVINCE, VINH))).toBe('Cả Nghệ An');
    expect(scopeLabel(DEFAULT_SCOPE_CHOICE, resolveAt(DEFAULT_SCOPE_CHOICE, null))).toBe('Cả nước');
  });
});

describe('scopeKey', () => {
  it('R12: đổi lớp, đổi tâm thì khác; tính lại không đổi gì thì giống', () => {
    const base = scopeKey(resolveAt(DEFAULT_SCOPE_CHOICE, BEN_THANH));
    expect(scopeKey(resolveAt(DEFAULT_SCOPE_CHOICE, BEN_THANH))).toBe(base);
    expect(scopeKey(resolveAt({ ...DEFAULT_SCOPE_CHOICE, layer: 2 }, BEN_THANH))).not.toBe(base);
    expect(scopeKey(resolveAt(DEFAULT_SCOPE_CHOICE, VINH))).not.toBe(base);
    expect(scopeKey(resolveAt(WHOLE_PROVINCE, BEN_THANH))).not.toBe(base);
  });
});

describe('shouldMoveOrigin', () => {
  it('R13: chỉ đổi tâm khi chưa có tâm hoặc đi xa hơn 200 m', () => {
    expect(shouldMoveOrigin(BEN_THANH, north(BEN_THANH, 150))).toBe(false);
    expect(shouldMoveOrigin(BEN_THANH, north(BEN_THANH, 250))).toBe(true);
    expect(shouldMoveOrigin(null, BEN_THANH)).toBe(true);
  });
});
