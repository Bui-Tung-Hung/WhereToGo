import type { PostgrestError } from '@supabase/supabase-js';
import { mapPostgrestError, ServerUnreachableError, type AppError } from './errors';
import { isUnreachableStatus } from './serverReachability';

/** Đổi lỗi của supabase-js sang lỗi của app; `status` là mã HTTP của câu trả lời, nếu có. */
function toAppError(error: PostgrestError, status: number | undefined): AppError {
  return status !== undefined && isUnreachableStatus(status)
    ? new ServerUnreachableError(error)
    : mapPostgrestError(error);
}

/**
 * Đọc câu trả lời của supabase-js, dùng chung cho mọi repository.
 *
 * @throws {ServerUnreachableError} Khi không gọi được máy chủ (P39 PLAN-Y11.md).
 * @throws {ApiError} Khi database báo lỗi (qua `mapPostgrestError`).
 */
export async function unwrap<T>(
  promise: PromiseLike<{ data: T | null; error: PostgrestError | null; status?: number }>,
): Promise<T> {
  const { data, error, status } = await promise;
  if (error) {
    throw toAppError(error, status);
  }
  return data as T;
}

/**
 * Chỉ kiểm tra lỗi của một lời gọi supabase-js không trả dữ liệu (ví dụ `delete`).
 *
 * @throws {ServerUnreachableError} Khi không gọi được máy chủ (P39 PLAN-Y11.md).
 * @throws {ApiError} Khi database báo lỗi (qua `mapPostgrestError`).
 */
export async function assertNoError(
  promise: PromiseLike<{ error: PostgrestError | null; status?: number }>,
): Promise<void> {
  const { error, status } = await promise;
  if (error) {
    throw toAppError(error, status);
  }
}
