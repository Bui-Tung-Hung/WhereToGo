import { describe, expect, it } from 'vitest';
import { tagFormSchema } from './tagSchema';

describe('tagFormSchema', () => {
  it('F8. tên được cắt khoảng trắng hai đầu', () => {
    const input = { name: '  Ăn khuya ', facet: 'purpose', categoryIds: ['cat-1'] };
    expect(tagFormSchema.parse(input)).toEqual({ ...input, name: 'Ăn khuya' });
  });

  it('F8. tên trống hoặc quá dài báo đúng câu lỗi', () => {
    for (const name of ['   ', 'a'.repeat(51)]) {
      const result = tagFormSchema.safeParse({ name, facet: 'dish', categoryIds: ['cat-1'] });
      expect(result.error?.issues[0]?.message).toBe('Tên lựa chọn phải từ 1 đến 50 ký tự.');
    }
  });

  it('F8. không chọn nhóm nào, hoặc tầng lạ thì lỗi', () => {
    const withoutGroup = tagFormSchema.safeParse({ name: 'Bún', facet: 'dish', categoryIds: [] });
    expect(withoutGroup.error?.issues[0]?.message).toBe('Chọn ít nhất một nhóm');
    expect(
      tagFormSchema.safeParse({ name: 'Bún', facet: 'mood', categoryIds: ['cat-1'] }).success,
    ).toBe(false);
  });
});
