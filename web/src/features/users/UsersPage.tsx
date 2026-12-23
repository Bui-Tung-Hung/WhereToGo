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
} from '@ionic/react';
import { alertCircleOutline } from 'ionicons/icons';
import { toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { formatDateTime } from '../../shared/time/dateTime';
import { ROLE_LABELS } from '../roles/permissions';
import { getUserActions } from './userActions';
import { useUserActionSheet } from './useUserActionSheet';
import { useUsers } from './userQueries';

/**
 * Trang "Người dùng" (P11 PLAN-SELFHOST-2C.md, P6 PLAN-SELFHOST-2D.md), chỉ admin: mọi tài khoản
 * kèm email, vai trò, lần đăng nhập gần nhất, nhãn "Đã chặn". Bấm một dòng (trừ tài khoản chủ, và
 * chỉ khi online) để đổi vai trò, chặn hoặc bỏ chặn.
 */
export function UsersPage(): React.JSX.Element {
  const usersQuery = useUsers();
  const { openActions, isPending } = useUserActionSheet();
  const isOnline = useOnlineStatus();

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
          const canOpen = isOnline && !isPending && getUserActions(user).length > 0;
          return (
            <IonItem
              key={user.id}
              button={canOpen}
              detail={false}
              onClick={canOpen ? () => openActions(user) : undefined}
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
              {user.isBlocked && (
                <IonBadge slot="end" color="danger">
                  Đã chặn
                </IonBadge>
              )}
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
