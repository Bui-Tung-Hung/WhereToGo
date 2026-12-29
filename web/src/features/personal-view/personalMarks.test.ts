import { describe, expect, it } from 'vitest';
import { canRemove, isPersonal, personalMarks, type PersonalMark } from './personalMarks';

const ME = 'me';
const STARRED_AT = '2026-12-01T00:00:00.000Z';

interface MarkCase {
  name: string;
  userId: string;
  favoritedAt: string | null;
  likeCount: number;
  marks: PersonalMark[];
  removable: boolean;
}

const CASES: MarkCase[] = [
  {
    name: 'tự đăng',
    userId: ME,
    favoritedAt: null,
    likeCount: 0,
    marks: ['own'],
    removable: false,
  },
  {
    name: 'tự đăng, có sao',
    userId: ME,
    favoritedAt: STARRED_AT,
    likeCount: 0,
    marks: ['own', 'starred'],
    removable: false,
  },
  {
    name: 'tự đăng, đã thả tim',
    userId: ME,
    favoritedAt: null,
    likeCount: 2,
    marks: ['own', 'liked'],
    removable: false,
  },
  {
    name: 'tự đăng, có cả sao và tim',
    userId: ME,
    favoritedAt: STARRED_AT,
    likeCount: 1,
    marks: ['own', 'starred'],
    removable: false,
  },
  {
    name: 'người khác đăng, có sao',
    userId: 'other',
    favoritedAt: STARRED_AT,
    likeCount: 0,
    marks: ['starred'],
    removable: true,
  },
  {
    name: 'người khác đăng, đã thả tim',
    userId: 'other',
    favoritedAt: null,
    likeCount: 1,
    marks: ['liked'],
    removable: true,
  },
  {
    name: 'người khác đăng, có cả sao và tim',
    userId: 'other',
    favoritedAt: STARRED_AT,
    likeCount: 3,
    marks: ['starred'],
    removable: true,
  },
  {
    name: 'người khác đăng, chưa có gì',
    userId: 'other',
    favoritedAt: null,
    likeCount: 0,
    marks: [],
    removable: false,
  },
];

describe('personalMarks', () => {
  it.each(CASES)('M1. $name', ({ marks, ...place }) => {
    expect(personalMarks(place, ME)).toEqual(marks);
    expect(isPersonal(place, ME)).toBe(marks.length > 0);
  });

  it('M1. điểm hứng thú cao nhưng đã gỡ (số lượt 0) thì không thuộc Cá nhân', () => {
    const place = { userId: 'other', favoritedAt: null, likeCount: 0, interestScore: 5 };
    expect(isPersonal(place, ME)).toBe(false);
  });

  it('M1. chưa đăng nhập thì không quán nào là quán mình đăng', () => {
    expect(personalMarks({ userId: ME, favoritedAt: null, likeCount: 0 }, null)).toEqual([]);
  });
});

describe('canRemove', () => {
  it.each(CASES)('M2. $name', ({ removable, ...place }) => {
    expect(canRemove(place, ME)).toBe(removable);
  });
});
