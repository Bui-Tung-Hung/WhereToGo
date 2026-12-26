import { useMediaQuery } from './useMediaQuery';

/** `true` khi người dùng bật "Giảm chuyển động" của hệ điều hành; tự cập nhật khi đổi cài đặt. */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
