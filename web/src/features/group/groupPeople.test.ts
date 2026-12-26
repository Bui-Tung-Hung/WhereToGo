import { describe, expect, it } from 'vitest';
import type { LatLng } from '../../shared/geo/distance';
import { chooseGroup, DEFAULT_SCOPE_CHOICE, type GroupPerson } from '../place-scope/placeScope';
import {
  addPerson,
  createCompanion,
  createMe,
  groupDistances,
  isFarApart,
  MAX_PEOPLE,
  personName,
  startingPeople,
} from './groupPeople';

const BEN_THANH: LatLng = { latitude: 10.7725, longitude: 106.698 };
const THU_DUC: LatLng = { latitude: 10.85, longitude: 106.77 };
const VINH: LatLng = { latitude: 18.6796, longitude: 105.6813 };

const ME = createMe(BEN_THANH);
const AN = createCompanion(THU_DUC, 'Đường Võ Văn Ngân');
const BINH = createCompanion(BEN_THANH, 'Toạ độ đã dán');

describe('startingPeople', () => {
  it('T1: đang có nhóm thì là nhóm đó', () => {
    const people: readonly GroupPerson[] = [AN, BINH];
    expect(startingPeople(chooseGroup(people), BEN_THANH)).toBe(people);
  });

  it('T1: chưa có nhóm thì là "Tôi" nếu đã biết vị trí, không thì rỗng', () => {
    expect(startingPeople(DEFAULT_SCOPE_CHOICE, BEN_THANH)).toEqual([ME]);
    expect(startingPeople(DEFAULT_SCOPE_CHOICE, null)).toEqual([]);
  });
});

describe('personName', () => {
  it('T2: theo thứ tự trong nhóm, "Tôi" cũng chiếm một số', () => {
    expect([ME, AN].map(personName)).toEqual(['Tôi', 'Người 2']);
    expect([AN, BINH].map(personName)).toEqual(['Người 1', 'Người 2']);
  });
});

describe('addPerson', () => {
  it('T2b: người khác vào cuối, "Tôi" vào đầu', () => {
    expect(addPerson([ME, AN], BINH)).toEqual([ME, AN, BINH]);
    expect(addPerson([AN, BINH], ME)).toEqual([ME, AN, BINH]);
  });

  it('T2b: đã đủ 10 người thì giữ nguyên', () => {
    const full = Array.from({ length: MAX_PEOPLE }, () => createCompanion(THU_DUC, 'Thủ Đức'));
    expect(addPerson(full, AN)).toBe(full);
    expect(addPerson(full, ME)).toBe(full);
  });
});

describe('isFarApart', () => {
  it('T3: TP.HCM và Vinh thì xa; trong TP.HCM hoặc chưa có ai thì không', () => {
    expect(isFarApart([ME, createCompanion(VINH, 'Vinh')])).toBe(true);
    expect(isFarApart([ME, AN])).toBe(false);
    expect(isFarApart([])).toBe(false);
  });
});

describe('groupDistances', () => {
  it('T4: bỏ "Tôi", người sau giữ đúng số thứ tự', () => {
    const distances = groupDistances([ME, AN, BINH], BEN_THANH);
    expect(distances.map(({ name }) => name)).toEqual(['Người 2', 'Người 3']);
    expect(Math.round((distances[0]?.meters ?? 0) / 100)).toBe(117);
    expect(distances[1]?.meters).toBe(0);
  });

  it('T4: quán chưa có vị trí thì rỗng', () => {
    expect(groupDistances([AN, BINH], { latitude: null, longitude: null })).toEqual([]);
  });
});
