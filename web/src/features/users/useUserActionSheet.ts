import { useIonActionSheet, useIonAlert, useIonToast } from '@ionic/react';
import { toUserMessage } from '../../lib/errors';
import { ROLE_LABELS } from '../roles/permissions';
import { ROLE_ORDER, type Role } from '../roles/roleRepository';
import type { AppUser } from './types';
import { getUserActions, type UserAction } from './userActions';
import { useSetUserBlocked, useSetUserRole } from './userQueries';

const SUCCESS_TOAST_MS = 2000;

const ACTION_LABELS: Record<UserAction, string> = {
  change_role: 'Đổi vai trò',
  block: 'Chặn tài khoản',
  unblock: 'Bỏ chặn',
};

/** Kết quả của `useUserActionSheet`. */
export interface UserActionSheet {
  /** Mở bảng chọn việc cho một tài khoản. */
  openActions: (user: AppUser) => void;
  /** Đang ghi thay đổi. */
  isPending: boolean;
}

/**
 * Bảng chọn việc của trang "Người dùng" (P6 PLAN-SELFHOST-2D.md): đổi vai trò, chặn, bỏ chặn, kèm
 * hộp hỏi lại, toast và hộp lỗi. Các việc hiện ra theo `getUserActions`.
 */
export function useUserActionSheet(): UserActionSheet {
  const setUserRole = useSetUserRole();
  const setUserBlocked = useSetUserBlocked();
  const [presentActionSheet] = useIonActionSheet();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();

  /** Toast khi xong, hộp lỗi khi hỏng. */
  function reportWith(successMessage: string) {
    return {
      onSuccess: () => void presentToast({ message: successMessage, duration: SUCCESS_TOAST_MS }),
      onError: (error: unknown) =>
        void presentAlert({ header: 'Lỗi', message: toUserMessage(error), buttons: ['Đóng'] }),
    };
  }

  function chooseRole(user: AppUser): void {
    void presentAlert({
      header: 'Đổi vai trò',
      message: user.label,
      inputs: ROLE_ORDER.map((role) => ({
        type: 'radio' as const,
        label: ROLE_LABELS[role],
        value: role,
        checked: role === user.role,
      })),
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        {
          text: 'Lưu',
          handler: (role: Role | undefined) => {
            if (role === undefined || role === user.role) {
              return;
            }
            setUserRole.mutate({ userId: user.id, role }, reportWith('Đã đổi vai trò.'));
          },
        },
      ],
    });
  }

  function confirmBlock(user: AppUser): void {
    void presentAlert({
      header: 'Chặn tài khoản',
      message: `Chặn "${user.label}"? Người này không thêm quán, gửi đề xuất, tải ảnh được nữa, và bị đăng xuất trong tối đa 1 giờ.`,
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        {
          text: 'Chặn',
          role: 'destructive',
          handler: () =>
            setUserBlocked.mutate(
              { userId: user.id, blocked: true },
              reportWith('Đã chặn tài khoản.'),
            ),
        },
      ],
    });
  }

  function confirmUnblock(user: AppUser): void {
    void presentAlert({
      header: 'Bỏ chặn',
      message: `Cho "${user.label}" dùng lại WhereToGo?`,
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        {
          text: 'Bỏ chặn',
          handler: () =>
            setUserBlocked.mutate({ userId: user.id, blocked: false }, reportWith('Đã bỏ chặn.')),
        },
      ],
    });
  }

  const actionHandlers: Record<UserAction, (user: AppUser) => void> = {
    change_role: chooseRole,
    block: confirmBlock,
    unblock: confirmUnblock,
  };

  function openActions(user: AppUser): void {
    void presentActionSheet({
      header: user.label,
      buttons: [
        ...getUserActions(user).map((action) => ({
          text: ACTION_LABELS[action],
          role: action === 'block' ? 'destructive' : undefined,
          handler: () => actionHandlers[action](user),
        })),
        { text: 'Huỷ', role: 'cancel' },
      ],
    });
  }

  return { openActions, isPending: setUserRole.isPending || setUserBlocked.isPending };
}
