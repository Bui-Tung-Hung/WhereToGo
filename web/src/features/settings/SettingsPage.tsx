import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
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
import { logOutOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { toUserMessage } from '../../lib/errors';
import { PRIVACY_POLICY_URL } from '../../lib/privacyPolicy';
import { signOut } from '../auth/authService';
import { useAuth } from '../auth/useAuth';
import { clearThumbnails } from '../photos/thumbnailCache';
import { usePendingProposals } from '../proposals/proposalQueries';
import { usePendingPlaces } from '../review/reviewQueries';
import { canManageTaxonomy, hasRole, ROLE_LABELS } from '../roles/permissions';
import { useMyRole } from '../roles/roleQueries';
import { shortUserId } from '../users/userLabels';
import { SettingsLinkItem } from './SettingsLinkItem';

const TOAST_DURATION_MS = 2000;

/**
 * Trang Cài đặt (mục 6.6 PLAN.md): tài khoản, vai trò (P19 PLAN-SELFHOST-2A.md) và mã tài khoản
 * để gửi khi yêu cầu xoá (P11 PLAN-SELFHOST-2D.md), "Đóng góp"
 * (Đề xuất của tôi) và "Quản lý" (manager/admin: hàng chờ duyệt kèm số chờ, quán đã xoá; admin
 * thêm người dùng, nhật ký — P2 PLAN-SELFHOST-2C.md), quản lý dữ liệu (nhóm và bộ lọc — chỉ admin,
 * P13; ảnh lưu tạm), thông tin ứng dụng kèm chính sách quyền riêng tư, và đăng xuất. Mở từ avatar ở trang chủ và trang vuốt
 * thẻ (U2), có nút quay lại trang chủ. Chưa biết vai trò thì coi là `user`.
 */
export function SettingsPage(): React.JSX.Element {
  const { user } = useAuth();
  const { data: role = 'user' } = useMyRole();
  const canManage = canManageTaxonomy(role);
  const isManager = hasRole(role, 'manager');
  const isAdmin = hasRole(role, 'admin');
  const { data: pendingPlaces = [] } = usePendingPlaces({ enabled: isManager });
  const { data: pendingProposals = [] } = usePendingProposals({ enabled: isManager });
  const pendingCount = pendingPlaces.length + pendingProposals.length;
  const navigate = useNavigate();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();

  async function handleClearThumbnails(): Promise<void> {
    await clearThumbnails();
    void presentToast({ message: 'Đã xoá ảnh đã lưu tạm', duration: TOAST_DURATION_MS });
  }

  function handleSignOut(): void {
    void presentAlert({
      header: 'Đăng xuất',
      message: 'Bạn có chắc muốn đăng xuất?',
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        {
          text: 'Đăng xuất',
          role: 'destructive',
          handler: () => {
            void (async () => {
              try {
                await signOut();
                navigate('/login', { replace: true });
              } catch (error) {
                void presentAlert({
                  header: 'Lỗi',
                  message: toUserMessage(error),
                  buttons: ['Đóng'],
                });
              }
            })();
          },
        },
      ],
    });
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" text="" />
          </IonButtons>
          <IonTitle>Cài đặt</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="wtg-page">
          <div className="wtg-group">
            <p className="wtg-group-title">Tài khoản</p>
            <IonList inset>
              <IonItem lines="none">
                <IonLabel>{user?.email ?? '(không có email)'}</IonLabel>
              </IonItem>
              <IonItem lines="none">
                <IonLabel>Vai trò</IonLabel>
                <IonNote slot="end">{ROLE_LABELS[role]}</IonNote>
              </IonItem>
              {user && (
                <IonItem lines="none">
                  <IonLabel>Mã tài khoản</IonLabel>
                  <IonNote slot="end">{shortUserId(user.id)}</IonNote>
                </IonItem>
              )}
            </IonList>
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Đóng góp</p>
            <IonList inset>
              <SettingsLinkItem label="Đề xuất của tôi" to="/settings/my-proposals" />
            </IonList>
          </div>

          {isManager && (
            <div className="wtg-group">
              <p className="wtg-group-title">Quản lý</p>
              <IonList inset>
                <SettingsLinkItem
                  label="Hàng chờ duyệt"
                  to="/settings/review"
                  badgeCount={pendingCount}
                />
                <SettingsLinkItem label="Quán đã xoá" to="/settings/deleted" />
                {isAdmin && <SettingsLinkItem label="Người dùng" to="/settings/users" />}
                {isAdmin && <SettingsLinkItem label="Nhật ký" to="/settings/audit" />}
              </IonList>
            </div>
          )}

          <div className="wtg-group">
            <p className="wtg-group-title">Dữ liệu</p>
            <IonList inset>
              {canManage && <SettingsLinkItem label="Quản lý nhóm" to="/settings/categories" />}
              {canManage && <SettingsLinkItem label="Quản lý bộ lọc" to="/settings/tags" />}
              <IonItem
                lines="none"
                button
                className="wtg-tap-target"
                onClick={() => void handleClearThumbnails()}
              >
                <IonLabel>Xoá ảnh đã lưu tạm</IonLabel>
              </IonItem>
            </IonList>
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Ứng dụng</p>
            <IonList inset>
              <IonItem lines="none">
                <IonLabel>Phiên bản</IonLabel>
                <IonNote slot="end">{__APP_VERSION__}</IonNote>
              </IonItem>
              <IonItem
                lines="none"
                href={PRIVACY_POLICY_URL}
                detail={false}
                className="wtg-tap-target"
              >
                <IonLabel>Chính sách quyền riêng tư</IonLabel>
              </IonItem>
              <IonItem lines="none">
                <p className="wtg-caption">Dữ liệu offline: chỉ xem</p>
              </IonItem>
              <IonItem lines="none">
                <p className="wtg-caption">
                  Ranh giới tỉnh: OCHA, geoBoundaries (CC BY 3.0 IGO), đã gộp và rút gọn
                </p>
              </IonItem>
              <IonItem lines="none">
                <p className="wtg-caption">Bản đồ: OpenFreeMap, © OpenMapTiles, © OpenStreetMap</p>
              </IonItem>
            </IonList>
          </div>

          <IonButton
            className="wtg-tap-target"
            expand="block"
            color="danger"
            fill="outline"
            style={{ marginTop: 24 }}
            onClick={handleSignOut}
          >
            <IonIcon icon={logOutOutline} slot="start" aria-hidden="true" />
            Đăng xuất
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
}
