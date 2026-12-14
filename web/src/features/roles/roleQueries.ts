import { useQuery } from '@tanstack/react-query';
import { fetchMyRole } from './roleRepository';

/** Khoá truy vấn vai trò của user đang đăng nhập (cache bị xoá hết khi đăng xuất). */
export const ROLE_QUERY_KEY = ['my-role'] as const;

/** Vai trò của user đang đăng nhập (RPC `my_role`). */
export function useMyRole() {
  return useQuery({ queryKey: ROLE_QUERY_KEY, queryFn: fetchMyRole });
}
