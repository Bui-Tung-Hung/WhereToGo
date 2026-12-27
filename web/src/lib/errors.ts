import type { PostgrestError } from '@supabase/supabase-js';

/**
 * Lỗi nghiệp vụ cơ sở của app: mọi lỗi đã phân loại đều là `AppError`
 * (hoặc lớp con), mang theo `code` ổn định để so khớp trong logic và UI.
 */
export class AppError extends Error {
  readonly code: string;

  constructor(code: string, message: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = new.target.name;
    this.code = code;
  }
}

/** Chưa đăng nhập hoặc phiên đăng nhập đã hết hạn. */
export class AuthRequiredError extends AppError {
  constructor(cause?: unknown) {
    super('auth_required', 'Authentication required', cause);
  }
}

/** Không gọi được mạng (mất kết nối, timeout tầng vận chuyển, v.v.). */
export class NetworkError extends AppError {
  constructor(cause?: unknown) {
    super('network_error', 'Network request failed', cause);
  }
}

/**
 * Không gọi được máy chủ: máy chủ nghỉ, không trả lời kịp, hoặc điện thoại không ra được Internet (P39
 * PLAN-Y11.md). Muốn biết là trường hợp nào thì kiểm bằng `useConnection().recheck()`.
 */
export class ServerUnreachableError extends AppError {
  constructor(cause?: unknown) {
    super('server_unreachable', 'Server is unreachable', cause);
  }
}

/** Server trả lỗi HTTP (4xx/5xx) kèm mã lỗi nghiệp vụ riêng của API. */
export class ApiError extends AppError {
  readonly status: number;

  constructor(status: number, code: string, message?: string, cause?: unknown) {
    super(code, message ?? `API error ${status}`, cause);
    this.status = status;
  }
}

/** Dữ liệu nhập không hợp lệ (ngoài phạm vi zod resolver của form). */
export class ValidationError extends AppError {
  constructor(message: string, cause?: unknown) {
    super('validation_error', message, cause);
  }
}

/** Lý do cụ thể khiến một thao tác ảnh (chuẩn bị, tải lên, tải về, xoá) thất bại. */
export type PhotoStorageErrorReason =
  | 'unsupported_type'
  | 'image_too_large'
  | 'decode_failed'
  | 'upload_failed'
  | 'upload_denied'
  | 'download_failed'
  | 'delete_failed';

/** Lỗi trong luồng chuẩn bị ảnh hoặc đọc/ghi ảnh trên Supabase Storage. */
export class PhotoStorageError extends AppError {
  constructor(reason: PhotoStorageErrorReason, message?: string, cause?: unknown) {
    super(reason, message ?? `Photo storage failed: ${reason}`, cause);
  }
}

/** Lý do trình duyệt không lấy được vị trí hiện tại. */
export type LocationErrorReason = 'denied' | 'unavailable' | 'timeout';

/** Không lấy được vị trí hiện tại từ Geolocation API. */
export class LocationError extends AppError {
  constructor(reason: LocationErrorReason, cause?: unknown) {
    super(reason, `Geolocation failed: ${reason}`, cause);
  }
}

/** Link Google Maps không phân tích được (sai định dạng, hoặc cần resolve trước). */
export class InvalidMapsLinkError extends AppError {
  constructor(reason = 'unsupported', cause?: unknown) {
    super(reason, `Invalid Google Maps link: ${reason}`, cause);
  }
}

/** App đang offline nên không thể thực hiện thao tác cần ghi dữ liệu. */
export class OfflineError extends AppError {
  constructor(cause?: unknown) {
    super('offline', 'App is offline', cause);
  }
}

/**
 * Đổi một lỗi PostgREST/Postgres (từ một lời gọi supabase-js tới bảng dữ
 * liệu của app: `places`, `tags`, `place_tags`, `photos`, `visits`) sang
 * `ApiError` dùng chung, giữ nguyên mã lỗi gốc (`error.code`, ví dụ mã lỗi
 * Postgres `23505` hay mã PostgREST `PGRST116`) để logic/UI so khớp khi cần.
 *
 * Dùng ở mọi repository gọi supabase-js (`tagRepository`, `placeRepository`,
 * `photoRepository`, `visitRepository`) thay vì bắt lỗi kiểu bắt-tất (silent
 * catch-all) — xem quy tắc chất lượng mã của dự án.
 *
 * @param error - Lỗi trả về trong trường `error` của một lời gọi supabase-js.
 * @param status - Mã trạng thái HTTP gần đúng nhất (mặc định 500 khi không rõ).
 */
export function mapPostgrestError(error: PostgrestError, status = 500): ApiError {
  return new ApiError(status, error.code || 'postgrest_error', error.message, error);
}

/**
 * Đổi một lỗi bất kỳ (đã phân loại hay chưa) thành câu thông báo tiếng Việt
 * hiển thị được cho người dùng.
 *
 * @param error - Lỗi bắt được, kiểu bất kỳ (từ `catch`).
 * @returns Câu thông báo tiếng Việt, ngắn gọn, phù hợp hiển thị trong toast/alert.
 */
export function toUserMessage(error: unknown): string {
  if (error instanceof AuthRequiredError) {
    return 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';
  }
  if (error instanceof NetworkError) {
    return 'Không có kết nối mạng, vui lòng thử lại.';
  }
  if (error instanceof ServerUnreachableError) {
    return 'Không kết nối được máy chủ. Máy chủ có thể đang nghỉ, hãy thử lại sau ít phút.';
  }
  if (error instanceof OfflineError) {
    return 'Bạn đang offline, không thể thực hiện thao tác này.';
  }
  if (error instanceof PhotoStorageError) {
    switch (error.code) {
      case 'unsupported_type':
        return 'Định dạng ảnh không được hỗ trợ.';
      case 'image_too_large':
        return 'Ảnh quá lớn, vui lòng chọn ảnh khác.';
      case 'decode_failed':
        return 'Trình duyệt này không đọc được ảnh này, hãy chọn ảnh JPEG.';
      case 'upload_failed':
        return 'Không tải được ảnh lên, vui lòng thử lại.';
      case 'upload_denied':
        return 'Không tải ảnh lên được: bạn đã đủ 300 ảnh, kho ảnh đã đầy, hoặc tài khoản bị chặn.';
      case 'download_failed':
        return 'Không tải được ảnh.';
      case 'delete_failed':
        return 'Không xoá được ảnh, vui lòng thử lại.';
      default:
        return 'Không thể xử lý ảnh, vui lòng thử lại.';
    }
  }
  if (error instanceof LocationError) {
    switch (error.code) {
      case 'denied':
        return 'Bạn chưa cho phép truy cập vị trí.';
      case 'unavailable':
        return 'Không xác định được vị trí hiện tại.';
      case 'timeout':
        return 'Hết thời gian chờ xác định vị trí.';
      default:
        return 'Không lấy được vị trí hiện tại.';
    }
  }
  if (error instanceof InvalidMapsLinkError) {
    return error.code === 'needs_resolve'
      ? 'Không lấy được link đầy đủ, vui lòng thử lại.'
      : 'Link Google Maps không hợp lệ.';
  }
  if (error instanceof ValidationError) {
    return error.message || 'Dữ liệu không hợp lệ.';
  }
  if (error instanceof ApiError) {
    // Mã lỗi Postgres: 23505 = unique_violation (vd. trùng tên nhãn); 4 mã tiếp theo do các hàm
    // database của đợt 2b ném ra (P14 PLAN-SELFHOST-2B.md); PT403, PT429 do giới hạn và chặn tài
    // khoản (P2, P6 PLAN-SELFHOST-2D.md).
    switch (error.code) {
      case '23505':
        return 'Dữ liệu này đã tồn tại.';
      case '42501':
        return 'Bạn không có quyền làm việc này.';
      case '55000':
        return 'Địa điểm đã thay đổi, hãy tải lại trang.';
      case 'P0002':
        return 'Không tìm thấy dữ liệu, có thể đã bị xoá.';
      case '22023':
        return 'Dữ liệu không hợp lệ.';
      case 'PT429':
        return 'Bạn đã đạt giới hạn trong 24 giờ, hãy thử lại sau.';
      case 'PT403':
        return 'Tài khoản của bạn đã bị chặn, không làm được việc này.';
      default:
        return 'Đã có lỗi xảy ra, vui lòng thử lại.';
    }
  }
  if (error instanceof AppError) {
    return 'Đã có lỗi xảy ra, vui lòng thử lại.';
  }
  return 'Đã có lỗi không mong muốn xảy ra.';
}
