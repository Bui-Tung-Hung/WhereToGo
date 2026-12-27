import { describe, expect, it } from 'vitest';
import { googleCid, isSameGooglePlace } from './placeRef';

describe('googleCid', () => {
  it('R1. đổi mã 0x…:0x… sang số thập phân, kể cả số vượt số nguyên thường', () => {
    expect(googleCid('0x31752f0b2f0e1c1b:0x157fd10f883d27db')).toBe('1549186661479163867');
    expect(googleCid('0x31752f0b2f0e1c1b:0xf301d3afd6504a1a')).toBe('17510509578361522714');
  });

  it('R1. mã kiểu cid:<số> trả lại số đó', () => {
    expect(googleCid('cid:123')).toBe('123');
  });

  it('R2. mã ChIJ…, chuỗi lạ, null thì null', () => {
    expect(googleCid('ChIJN1t_tDeuEmsRUsoyG83frY4')).toBeNull();
    expect(googleCid('0x31752f0b2f0e1c1b')).toBeNull();
    expect(googleCid('cid:abc')).toBeNull();
    expect(googleCid('')).toBeNull();
    expect(googleCid(null)).toBeNull();
  });
});

describe('isSameGooglePlace', () => {
  it('R2. hai kiểu ghi của cùng một quán là giống nhau', () => {
    expect(isSameGooglePlace('0x1:0x7b', 'cid:123')).toBe(true);
    expect(isSameGooglePlace('0x1:0x7B', '0x2:0x7b')).toBe(true);
    expect(isSameGooglePlace('ChIJabc', 'ChIJabc')).toBe(true);
  });

  it('R2. mã khác nhau hoặc thiếu mã thì không giống', () => {
    expect(isSameGooglePlace('cid:123', 'cid:124')).toBe(false);
    expect(isSameGooglePlace('ChIJabc', 'ChIJabd')).toBe(false);
    expect(isSameGooglePlace(null, null)).toBe(false);
    expect(isSameGooglePlace('cid:123', null)).toBe(false);
  });
});
