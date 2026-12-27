import {
  IonBackButton,
  IonBadge,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonToast,
} from '@ionic/react';
import {
  addOutline,
  alertCircleOutline,
  createOutline,
  navigateOutline,
  shareOutline,
  star,
  starOutline,
} from 'ionicons/icons';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ServerUnreachableError, toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { StarRatingView } from '../../shared/components/StarRatingView';
import { StatusChip } from '../../shared/components/StatusChip';
import { formatVndRange } from '../../shared/money/vnd';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { useAuth } from '../auth/useAuth';
import { useCategories } from '../categories/categoryQueries';
import { resolvePlaceCategories } from '../categories/categoryRules';
import { ConnectionBanner } from '../connection/ConnectionBanner';
import { useConnection } from '../connection/useConnection';
import { OpeningHoursView } from '../opening-hours/OpeningHoursView';
import { PhotoGallery } from '../photos/PhotoGallery';
import { PlaceProposalActions } from '../proposals/PlaceProposalActions';
import { PlaceReviewPanel } from '../review/PlaceReviewPanel';
import { canEditPlace, hasRole } from '../roles/permissions';
import { useMyRole } from '../roles/roleQueries';
import { canSharePlace } from '../share/placeShareText';
import { useSharePlaces } from '../share/useSharePlaces';
import { useTags } from '../tags/tagQueries';
import { AddVisitSheet } from '../visits/AddVisitSheet';
import { VisitLog } from '../visits/VisitLog';
import { buildGoogleMapsLink } from './buildGoogleMapsLink';
import { openMapsLink } from './openMapsLink';
import { PlaceFacetLines } from './PlaceFacetLines';
import { PersonalStateSheet } from './PersonalStateSheet';
import { usePlace, useSetFavorite } from './placeQueries';
import { ReviewStatusBadge } from './ReviewStatusBadge';
import type { PlaceWithRelations } from './types';
import { usePlaceDistance } from './usePlaceDistance';

const SUCCESS_TOAST_MS = 1500;
const ERROR_TOAST_MS = 2500;

/**
 * Chi tiết một địa điểm (mục 6.6 PLAN.md, mục 6.7 PLAN-UI-1.md): ảnh → tên → nhãn duyệt/trạng
 * thái/sao → khung "Duyệt quán" (P1 PLAN-SELFHOST-2B.md) → nhóm → đặc điểm → thông tin (địa chỉ/giá/
 * khoảng cách) → giờ mở cửa → câu chuyện → ghi chú của bạn → các lần đi → "Góp ý cho quán"
 * (người không sửa thẳng được, P6 và P7 PLAN-SELFHOST-2C.md) → "Quản lý" (manager/admin: "Lịch sử
 * phiên bản", P9 PLAN-SELFHOST-2C.md); header có nút gửi cho bạn bè (quán đã duyệt, hiện cả khi mất
 * mạng — P13 PLAN-Y11.md) và nút Yêu thích; thanh dưới cố định gồm "Mở Google Maps" và "Sửa" (người
 * sửa được quán) hoặc "Sửa đánh giá" (người khác, mở sheet phần riêng — P16 PLAN-SELFHOST-2A.md). Quán
 * đã xoá mềm (chỉ manager/admin mở được) không có "Sửa" và "Sửa đánh giá" (P8 PLAN-SELFHOST-2B.md).
 * Chưa biết vai trò thì coi là `user`. Không gọi được máy chủ mà máy này chưa có quán thì nói đúng như vậy,
 * không nói quán đã bị xoá (mục 3.5 PLAN-Y11.md).
 */
export function PlaceDetailPage(): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { status: connectionStatus, recheck } = useConnection();
  const placeQuery = usePlace(id ?? '');
  const { data: tags = [] } = useTags();
  const { data: categories = [] } = useCategories();
  const setFavorite = useSetFavorite();
  const sharePlaces = useSharePlaces();
  const [presentToast] = useIonToast();
  const [isAddVisitOpen, setIsAddVisitOpen] = useState(false);
  const [isPersonalStateOpen, setIsPersonalStateOpen] = useState(false);
  const { user } = useAuth();
  const { data: role = 'user' } = useMyRole();

  const place = placeQuery.data;
  // Khoảng cách chỉ là thông tin phụ: không bật hộp xin quyền vị trí ở trang này.
  const distanceText = usePlaceDistance(place ?? null);

  function handleToggleFavorite(current: PlaceWithRelations): void {
    const favorited = current.favoritedAt === null;
    setFavorite.mutate(
      { id: current.id, favorited },
      {
        onSuccess: () =>
          void presentToast({
            message: favorited ? 'Đã thêm vào Yêu thích' : 'Đã bỏ khỏi Yêu thích',
            duration: SUCCESS_TOAST_MS,
          }),
        onError: (error) =>
          void presentToast({
            message: toUserMessage(error),
            duration: ERROR_TOAST_MS,
            color: 'danger',
          }),
      },
    );
  }

  /** Máy chủ nghỉ thì kiểm lại máy chủ; chạy rồi thì app tự tải lại mọi thứ. */
  function retryLoad(): void {
    void (connectionStatus === 'server_down' ? recheck() : placeQuery.refetch());
  }

  if (placeQuery.isLoading) {
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonBackButton defaultHref="/home" text="" />
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent className="ion-padding">
          <p className="wtg-caption">Đang tải…</p>
        </IonContent>
      </IonPage>
    );
  }

  if (!place) {
    return (
      <IonPage>
        <IonHeader>
          <IonToolbar>
            <IonButtons slot="start">
              <IonBackButton defaultHref="/home" text="" />
            </IonButtons>
          </IonToolbar>
        </IonHeader>
        <IonContent className="ion-padding">
          {placeQuery.error instanceof ServerUnreachableError ? (
            <EmptyState
              icon={alertCircleOutline}
              title="Không tải được địa điểm"
              message={toUserMessage(placeQuery.error)}
              action={{ label: 'Thử lại', onClick: retryLoad }}
            />
          ) : (
            <EmptyState
              icon={alertCircleOutline}
              title="Không tìm thấy địa điểm"
              message="Địa điểm này có thể đã bị xoá."
            />
          )}
        </IonContent>
      </IonPage>
    );
  }

  const mapsLink = buildGoogleMapsLink(place);
  const priceText = formatVndRange(place.priceMinVnd, place.priceMaxVnd);
  const isFavorite = place.favoritedAt !== null;
  const canEdit = canEditPlace(place, role, user?.id ?? null);
  const isDeleted = place.deletedAt !== null;
  const placeCategories = resolvePlaceCategories(place, categories);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/home" text="" />
          </IonButtons>
          <IonTitle>{place.name}</IonTitle>
          <IonButtons slot="end">
            {canSharePlace(place) && (
              <IonButton
                className="wtg-tap-target"
                aria-label="Gửi quán cho bạn bè"
                onClick={() => void sharePlaces([place])}
              >
                <IonIcon
                  slot="icon-only"
                  icon={shareOutline}
                  aria-hidden="true"
                  style={{ fontSize: 24 }}
                />
              </IonButton>
            )}
            {isOnline && (
              <IonButton
                className="wtg-tap-target"
                aria-label={isFavorite ? 'Bỏ khỏi Yêu thích' : 'Thêm vào Yêu thích'}
                onClick={() => handleToggleFavorite(place)}
              >
                <IonIcon
                  slot="icon-only"
                  icon={isFavorite ? star : starOutline}
                  aria-hidden="true"
                  style={{ fontSize: 24 }}
                />
              </IonButton>
            )}
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <ConnectionBanner />
        <div className="wtg-page" style={{ paddingBottom: 96 }}>
          <PhotoGallery photos={place.photos} />

          <h1 className="wtg-display" style={{ marginTop: 16 }}>
            {place.name}
          </h1>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 8,
              flexWrap: 'wrap',
            }}
          >
            <ReviewStatusBadge status={place.reviewStatus} />
            <StatusChip status={place.status} />
            <StarRatingView value={place.rating} />
          </div>

          <PlaceReviewPanel
            place={place}
            role={role}
            currentUserId={user?.id ?? null}
            isOnline={isOnline}
          />

          {placeCategories.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              {placeCategories.map((category) => (
                <IonBadge key={category.id} color="primary">
                  {category.name}
                </IonBadge>
              ))}
            </div>
          )}

          <PlaceFacetLines tagIds={place.tagIds} tags={tags} />

          <div className="wtg-group" style={{ marginTop: 24 }}>
            <p className="wtg-group-title">Thông tin</p>
            {place.address && <p style={{ margin: '0 0 4px' }}>{place.address}</p>}
            {priceText && (
              <p className="wtg-caption" style={{ margin: '0 0 4px' }}>
                {priceText}
              </p>
            )}
            {distanceText && (
              <p className="wtg-caption" style={{ margin: 0 }}>
                Cách bạn {distanceText}
              </p>
            )}
            {!place.address && !priceText && !distanceText && (
              <p className="wtg-caption" style={{ color: 'var(--ion-color-medium)' }}>
                Chưa có thông tin.
              </p>
            )}
          </div>

          <div className="wtg-group">
            <OpeningHoursView hours={place.openingHours} />
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Câu chuyện</p>
            <p className="wtg-caption" style={{ whiteSpace: 'pre-line' }}>
              {place.story || 'Chưa có câu chuyện.'}
            </p>
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Ghi chú của bạn</p>
            <p className="wtg-caption">{place.notes || 'Chưa có ghi chú.'}</p>
          </div>

          <div className="wtg-group">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <p className="wtg-group-title" style={{ margin: 0 }}>
                Các lần đi
              </p>
              {isOnline && (
                <IonButton
                  className="wtg-tap-target"
                  size="small"
                  fill="clear"
                  onClick={() => setIsAddVisitOpen(true)}
                >
                  <IonIcon icon={addOutline} slot="start" aria-hidden="true" />
                  Thêm lần đi
                </IonButton>
              )}
            </div>
            <VisitLog placeId={place.id} />
          </div>

          <PlaceProposalActions place={place} canEdit={canEdit} isOnline={isOnline} />

          {hasRole(role, 'manager') && (
            <div className="wtg-group">
              <p className="wtg-group-title">Quản lý</p>
              <IonButton
                className="wtg-tap-target"
                fill="outline"
                onClick={() => navigate(`/places/${place.id}/history`)}
              >
                Lịch sử phiên bản
              </IonButton>
            </div>
          )}
        </div>
      </IonContent>

      <IonFooter>
        <IonToolbar>
          <div
            style={{
              display: 'flex',
              gap: 8,
              padding: '8px 16px',
              paddingBottom: 'calc(8px + env(safe-area-inset-bottom))',
            }}
          >
            {mapsLink && (
              <IonButton
                className="wtg-tap-target"
                expand="block"
                color="tertiary"
                style={{ flex: 1 }}
                onClick={() => openMapsLink(mapsLink)}
              >
                <IonIcon icon={navigateOutline} slot="start" aria-hidden="true" />
                Mở Google Maps
              </IonButton>
            )}
            {isOnline && !isDeleted && canEdit && (
              <IonButton
                className="wtg-tap-target"
                expand="block"
                style={{ flex: 1 }}
                onClick={() => navigate(`/places/${place.id}/edit`)}
              >
                <IonIcon icon={createOutline} slot="start" aria-hidden="true" />
                Sửa
              </IonButton>
            )}
            {isOnline && !isDeleted && !canEdit && (
              <IonButton
                className="wtg-tap-target"
                expand="block"
                style={{ flex: 1 }}
                onClick={() => setIsPersonalStateOpen(true)}
              >
                <IonIcon icon={starOutline} slot="start" aria-hidden="true" />
                Sửa đánh giá
              </IonButton>
            )}
          </div>
        </IonToolbar>
      </IonFooter>

      <AddVisitSheet
        placeId={place.id}
        currentStatus={place.status}
        isOpen={isAddVisitOpen}
        onDismiss={() => setIsAddVisitOpen(false)}
      />
      <PersonalStateSheet
        place={place}
        isOpen={isPersonalStateOpen}
        onDismiss={() => setIsPersonalStateOpen(false)}
      />
    </IonPage>
  );
}
