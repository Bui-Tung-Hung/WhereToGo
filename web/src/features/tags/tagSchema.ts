import { z } from 'zod';
import { nameErrorMessage } from '../../shared/text/nameValidation';
import { FACET_IDS } from './facets';

/** Độ dài tối đa của tên lựa chọn (khớp `check` của cột `tags.name`). */
export const TAG_NAME_MAX_LENGTH = 50;

/** Cách gọi một dòng của bảng `tags` trong các câu của trang quản lý. */
export const TAG_NOUN = 'lựa chọn';

/**
 * Zod schema cho form thêm/sửa lựa chọn (mục 3.1 PLAN-Y8.md): tên, tầng và ít nhất một nhóm được
 * hiện. Trùng tên kiểm riêng bằng `validateName` (cần danh sách hiện có).
 */
export const tagFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, nameErrorMessage('empty', TAG_NOUN, TAG_NAME_MAX_LENGTH))
    .max(TAG_NAME_MAX_LENGTH, nameErrorMessage('too_long', TAG_NOUN, TAG_NAME_MAX_LENGTH)),
  facet: z.enum(FACET_IDS),
  categoryIds: z.array(z.string()).min(1, 'Chọn ít nhất một nhóm'),
});

/** Giá trị form lựa chọn — cũng là dữ liệu gửi lên `tagRepository`. */
export type TagInput = z.infer<typeof tagFormSchema>;
