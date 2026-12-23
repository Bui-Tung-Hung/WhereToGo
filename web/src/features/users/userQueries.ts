import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getCurrentUserId } from '../auth/authService';
import { QUERY_KEYS } from '../places/queryKeys';
import type { Role } from '../roles/roleRepository';
import { ROLE_QUERY_KEY } from '../roles/roleQueries';
import { uniqueUserIds } from './userLabels';
import { listUserLabels, listUsers } from './userRepository';
import { setUserBlocked, setUserRole } from './userService';

/** Mọi tài khoản (trang "Người dùng", chỉ admin). */
export function useUsers() {
  return useQuery({ queryKey: QUERY_KEYS.users, queryFn: listUsers });
}

/** Biến của `useSetUserRole`. */
export interface SetUserRoleVariables {
  userId: string;
  role: Role;
}

/**
 * Đổi vai trò (P11, P15 PLAN-SELFHOST-2C.md); thành công thì làm mới danh sách tài khoản, nhật
 * ký, và vai trò của mình khi đổi chính mình.
 */
export function useSetUserRole() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, SetUserRoleVariables>({
    mutationFn: ({ userId, role }) => setUserRole(userId, role),
    onSuccess: async (_data, { userId }) => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.auditLog });
      if (userId === (await getCurrentUserId())) {
        void queryClient.invalidateQueries({ queryKey: ROLE_QUERY_KEY });
      }
    },
  });
}

/** Biến của `useSetUserBlocked`. */
export interface SetUserBlockedVariables {
  userId: string;
  blocked: boolean;
}

/**
 * Chặn / bỏ chặn một tài khoản (P6 PLAN-SELFHOST-2D.md); thành công thì làm mới danh sách tài
 * khoản và nhật ký.
 */
export function useSetUserBlocked() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, SetUserBlockedVariables>({
    mutationFn: ({ userId, blocked }) => setUserBlocked(userId, blocked),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.users });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.auditLog });
    },
  });
}

/**
 * Tên người cho các trang quản lý (P13 PLAN-SELFHOST-2C.md). Chỉ chạy khi có ít nhất 1 id. Chỉ
 * dùng cho manager/admin: người khác không gọi được hàm database.
 *
 * @param ids Id người, có thể trùng hoặc `null` (được bỏ trước khi gọi).
 */
export function useUserLabels(ids: readonly (string | null)[]) {
  const uniqueIds = uniqueUserIds(ids);
  return useQuery({
    queryKey: QUERY_KEYS.userLabels(uniqueIds),
    queryFn: () => listUserLabels(uniqueIds),
    enabled: uniqueIds.length > 0,
  });
}
