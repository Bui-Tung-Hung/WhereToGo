import { describe, expect, it } from 'vitest';
import type { PlaceWithRelations } from '../places/types';
import {
  dropHiddenTagIds,
  findPlacesOnlyWithPurpose,
  formTags,
  groupByFacet,
  hasPurpose,
  isMissingPurpose,
  namesByFacet,
  offeredTags,
  purposeNames,
  type FacetId,
} from './facets';
import type { Tag } from './tagRepository';

function makeTag(id: string, facet: FacetId, categoryIds: string[]): Tag {
  return { id, name: `Tên ${id}`, facet, position: 1, categoryIds, createdAt: '2026-01-01' };
}

const FULL = makeTag('full', 'purpose', ['food']);
const DATE = makeTag('date', 'purpose', ['food', 'drink']);
const CHILL = makeTag('chill', 'vibe', ['food', 'drink']);
const SOCKET = makeTag('socket', 'amenity', ['drink']);
const RICE = makeTag('rice', 'dish', ['food']);
/** Không hiện ở nhóm nào, như lựa chọn tạo từ bản web cũ. */
const LOOSE = makeTag('loose', 'purpose', []);
const TAGS = [FULL, DATE, LOOSE, CHILL, SOCKET, RICE];

const NEW_PLACE = { categoryIds: [], tagIds: [] };

function idsOf(tags: readonly Tag[]): string[] {
  return tags.map((tag) => tag.id);
}

function makePlace(id: string, tagIds: string[]): PlaceWithRelations {
  return { id, tagIds } as PlaceWithRelations;
}

describe('groupByFacet', () => {
  it('F1. theo thứ tự tầng của app, bỏ tầng trống', () => {
    const groups = groupByFacet([RICE, SOCKET, DATE, FULL]);
    expect(groups.map(({ facet, tags }) => [facet.label, idsOf(tags)])).toEqual([
      ['Mục đích', ['date', 'full']],
      ['Tiện ích', ['socket']],
      ['Món chính', ['rice']],
    ]);
  });
});

describe('offeredTags', () => {
  it('F2. một nhóm, hai nhóm gộp không lặp, không nhóm nào', () => {
    expect(idsOf(offeredTags(TAGS, ['drink']))).toEqual(['date', 'chill', 'socket']);
    expect(idsOf(offeredTags(TAGS, ['food', 'drink']))).toEqual([
      'full',
      'date',
      'chill',
      'socket',
      'rice',
    ]);
    expect(offeredTags(TAGS, [])).toEqual([]);
  });
});

describe('formTags', () => {
  it('F2. thêm lựa chọn quán đã có mà nhóm lúc mở form không cho hiện', () => {
    const initial = { categoryIds: ['drink'], tagIds: ['loose', 'rice', 'date'] };
    expect(idsOf(formTags(TAGS, ['drink'], initial))).toEqual([
      'date',
      'loose',
      'chill',
      'socket',
      'rice',
    ]);
  });

  it('F2. không giữ lựa chọn chỉ thành không hợp vì vừa đổi nhóm trong form', () => {
    const initial = { categoryIds: ['food'], tagIds: ['full', 'rice'] };
    expect(idsOf(formTags(TAGS, ['drink'], initial))).toEqual(['date', 'chill', 'socket']);
  });
});

describe('isMissingPurpose', () => {
  it('F3. chưa chọn, hoặc chỉ chọn Mục đích không hợp nhóm thì thiếu', () => {
    const shown = formTags(TAGS, ['drink'], NEW_PLACE);
    expect(isMissingPurpose([], shown)).toBe(true);
    expect(isMissingPurpose(['full', 'chill'], shown)).toBe(true);
    expect(isMissingPurpose(['date'], shown)).toBe(false);
  });

  it('F3. nhóm không có Mục đích nào thì không thiếu; chưa tải được danh sách thì thiếu', () => {
    expect(isMissingPurpose([], [CHILL, SOCKET])).toBe(false);
    expect(isMissingPurpose(['date'], undefined)).toBe(true);
  });
});

describe('hasPurpose', () => {
  it('chỉ tính lựa chọn thuộc Mục đích', () => {
    expect(hasPurpose(['chill', 'date'], TAGS)).toBe(true);
    expect(hasPurpose(['chill', 'gone'], TAGS)).toBe(false);
  });
});

describe('dropHiddenTagIds', () => {
  it('F4. bỏ cái đang ẩn, giữ thứ tự và giữ id không có trong danh sách', () => {
    const shown = formTags(TAGS, ['drink'], NEW_PLACE);
    expect(dropHiddenTagIds(['gone', 'socket', 'rice', 'date'], shown, TAGS)).toEqual([
      'gone',
      'socket',
      'date',
    ]);
  });

  it('F4. giữ cái quán có sẵn dù nhóm không cho hiện; danh sách chưa tải thì giữ hết', () => {
    const initial = { categoryIds: ['drink'], tagIds: ['loose'] };
    const shown = formTags(TAGS, ['drink'], initial);
    expect(dropHiddenTagIds(['loose', 'full'], shown, TAGS)).toEqual(['loose']);
    expect(dropHiddenTagIds(['loose', 'full'], [], [])).toEqual(['loose', 'full']);
  });
});

describe('namesByFacet, purposeNames', () => {
  it('F5. chia tên theo tầng, bỏ tầng trống và id không còn', () => {
    const lines = namesByFacet(['rice', 'gone', 'date', 'full'], TAGS);
    expect(lines.map(({ facet, names }) => [facet.id, names])).toEqual([
      ['purpose', ['Tên full', 'Tên date']],
      ['dish', ['Tên rice']],
    ]);
  });

  it('F5. bảng tên cho thẻ quán chỉ có Mục đích', () => {
    expect([...purposeNames(TAGS).keys()]).toEqual(['full', 'date', 'loose']);
  });
});

describe('findPlacesOnlyWithPurpose', () => {
  it('F6. chỉ tính quán có đúng một Mục đích là lựa chọn đó', () => {
    const only = makePlace('only', ['date', 'chill']);
    const both = makePlace('both', ['date', 'full']);
    const other = makePlace('other', ['full']);
    expect(findPlacesOnlyWithPurpose([only, both, other], DATE, TAGS)).toEqual([only]);
  });

  it('F6. lựa chọn không phải Mục đích thì không chặn gì', () => {
    expect(findPlacesOnlyWithPurpose([makePlace('a', ['chill'])], CHILL, TAGS)).toEqual([]);
  });
});
