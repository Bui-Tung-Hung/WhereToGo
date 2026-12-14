import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { hasRole } from './permissions';
import type { Role } from './roleRepository';
import { useMyRole } from './roleQueries';

export interface RequireRoleProps {
  /** Vai trò thấp nhất được vào trang. */
  minRole: Role;
  children: ReactNode;
}

/**
 * Bọc quanh trang chỉ một số vai trò được vào (P13 PLAN-SELFHOST-2A.md). Đặt BÊN TRONG
 * `RequireAuth`. Chưa có dữ liệu vai trò → không vẽ gì; không đủ vai trò → chuyển về
 * `#/settings`; đủ → vẽ `children`.
 */
export function RequireRole({ minRole, children }: RequireRoleProps): React.JSX.Element | null {
  const { data: role } = useMyRole();

  if (role === undefined) {
    return null;
  }
  if (!hasRole(role, minRole)) {
    return <Navigate to="/settings" replace />;
  }
  return <>{children}</>;
}
