import {
  IonBackButton,
  IonBadge,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import { alertCircleOutline } from 'ionicons/icons';
import { toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { formatDateTime } from '../../shared/time/dateTime';
import { ROLE_LABELS } from '../roles/permissions';
import { ROLE_ORDER, type Role } from '../roles/roleRepository';
import type { AppUser } from './types';
import { useSetUserRole, useUsers } from './userQueries';

const SUCCESS_TOAST_MS = 2000;

/**
 * Trang "Người dùng" (P11 PLAN-SELFHOST-2C.md), chỉ admin: mọi tài khoản kèm email, vai trò, lần
 * đăng nhập gần nhất. Bấm một dòng (trừ tài khoản chủ, và chỉ khi online) để chọn vai trò mới.
 */
export function UsersPage(): React.JSX.Element {
  const usersQuery = useUsers();
  const setUserRole = useSetUserRole();
  const isOnline = useOnlineStatus();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();

  function handleChooseRole(user: AppUser): void {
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
            setUserRole.mutate(
              { userId: user.id, role },
              {
                onSuccess: () =>
                  void presentToast({ message: 'Đã đổi vai trò.', duration: SUCCESS_TOAST_MS }),
                onError: (error) =>
                  void presentAlert({
                    header: 'Lỗi',
                    message: toUserMessage(error),
                    buttons: ['Đóng'],
                  }),
              },
            );
          },
        },
      ],
    });
  }

  function renderContent(): React.JSX.Element {
    if (usersQuery.isError && !usersQuery.data) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được danh sách"
          message={toUserMessage(usersQuery.error)}
        />
      );
    }
    if (!usersQuery.data) {
      return <p className="wtg-caption">Đang tải…</p>;
    }
    return (
      <IonList>
        {usersQuery.data.map((user) => {
          const canChange = !user.isOwner && isOnline && !setUserRole.isPending;
          return (
            <IonItem
              key={user.id}
              button={canChange}
              detail={false}
              onClick={canChange ? () => handleChooseRole(user) : undefined}
            >
              <IonLabel>
                <h2>{user.label}</h2>
                {user.email && <p>{user.email}</p>}
                <p className="wtg-caption">
                  {user.lastSignInAt
                    ? `Đăng nhập gần nhất: ${formatDateTime(user.lastSignInAt)}`
                    : 'Chưa đăng nhập'}
                </p>
              </IonLabel>
              <IonNote slot="end">{ROLE_LABELS[user.role]}</IonNote>
              {user.isOwner && (
                <IonBadge slot="end" color="medium">
                  Chủ
                </IonBadge>
              )}
            </IonItem>
          );
        })}
      </IonList>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/settings" text="Cài đặt" />
          </IonButtons>
          <IonTitle>Người dùng</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="wtg-page">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
}
