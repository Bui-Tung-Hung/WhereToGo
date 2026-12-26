import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
} from '@ionic/react';
import { alertCircleOutline } from 'ionicons/icons';
import { useParams } from 'react-router-dom';
import { toUserMessage } from '../../lib/errors';
import { EmptyState } from '../../shared/components/EmptyState';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { useReturnToPage } from '../../shared/hooks/useReturnToPage';
import { formatDateTime } from '../../shared/time/dateTime';
import { useCategories } from '../categories/categoryQueries';
import { buildDiffNames, diffPlacePayloads } from '../place-diff/placeDiff';
import { PlaceDiffView } from '../place-diff/PlaceDiffView';
import { placeToPayload } from '../places/placePayload';
import { usePlace } from '../places/placeQueries';
import { useTags } from '../tags/tagQueries';
import { VERSION_REASON_LABELS } from './types';
import { usePlaceVersion, useRestorePlaceVersion } from './versionQueries';

const SUCCESS_TOAST_MS = 2000;

/**
 * Một phiên bản của quán (P9 PLAN-SELFHOST-2C.md), chỉ manager/admin: so nội dung hiện tại với
 * bản này ("Khôi phục bản này sẽ đổi:"), và nút "Khôi phục bản này" khi online, quán chưa xoá và
 * hai bên có khác biệt. Khôi phục xong thì về trang lịch sử (P37 PLAN-Y8.md). Phiên bản không
 * thuộc quán trong địa chỉ thì báo không tìm thấy (P16 PLAN-SELFHOST-2D.md).
 */
export function VersionDetailPage(): React.JSX.Element {
  const { id = '', versionId = '' } = useParams<{ id: string; versionId: string }>();
  const returnToPage = useReturnToPage();
  const isOnline = useOnlineStatus();
  const versionQuery = usePlaceVersion(versionId);
  const placeQuery = usePlace(id);
  const { data: categories = [] } = useCategories();
  const tagsQuery = useTags();
  const restoreVersion = useRestorePlaceVersion();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();

  const version = versionQuery.data;
  const place = placeQuery.data;
  const tags = tagsQuery.data;
  const isOtherPlace = version !== undefined && version.placeId !== id;
  const title = version && !isOtherPlace ? `Bản ${version.versionNo}` : 'Phiên bản';
  const diff =
    version && place && tags
      ? diffPlacePayloads(placeToPayload(place), version.snapshot, buildDiffNames(categories, tags))
      : null;

  function handleRestore(): void {
    if (!version || !place) {
      return;
    }
    const versionNo = version.versionNo;
    void presentAlert({
      header: 'Khôi phục bản cũ',
      message: `Khôi phục "${place.name}" về bản ${versionNo}? Nội dung hiện tại vẫn còn trong lịch sử.`,
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        {
          text: 'Khôi phục',
          handler: () =>
            restoreVersion.mutate(
              { versionId: version.id },
              {
                onSuccess: () => {
                  void presentToast({
                    message: `Đã khôi phục bản ${versionNo}.`,
                    duration: SUCCESS_TOAST_MS,
                  });
                  returnToPage(`/places/${id}/history`);
                },
                onError: (error) =>
                  void presentAlert({
                    header: 'Lỗi',
                    message: toUserMessage(error),
                    buttons: ['Đóng'],
                  }),
              },
            ),
        },
      ],
    });
  }

  function renderContent(): React.JSX.Element {
    if (isOtherPlace) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tìm thấy phiên bản"
          message="Phiên bản này không thuộc quán đang xem."
        />
      );
    }
    const error = versionQuery.error ?? placeQuery.error ?? tagsQuery.error;
    if (error && (!version || !place || !tags)) {
      return (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được phiên bản"
          message={toUserMessage(error)}
        />
      );
    }
    if (!version || !place || !diff) {
      return <p className="wtg-caption">Đang tải…</p>;
    }
    const canRestore = isOnline && place.deletedAt === null && diff.hasChanges;
    return (
      <>
        <p className="wtg-caption">
          {place.name} · {VERSION_REASON_LABELS[version.reason]} ·{' '}
          {formatDateTime(version.createdAt)}
        </p>
        <div className="wtg-group">
          <p className="wtg-group-title">Khôi phục bản này sẽ đổi:</p>
          {!diff.hasChanges && <p className="wtg-caption">Bản này giống nội dung hiện tại.</p>}
        </div>
        {diff.hasChanges && <PlaceDiffView diff={diff} beforeLabel="Hiện tại" afterLabel={title} />}
        {canRestore && (
          <div className="wtg-group">
            <IonButton
              className="wtg-tap-target"
              expand="block"
              disabled={restoreVersion.isPending}
              onClick={handleRestore}
            >
              Khôi phục bản này
            </IonButton>
          </div>
        )}
      </>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref={`/places/${id}/history`} text="Lịch sử" />
          </IonButtons>
          <IonTitle>{title}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="wtg-page">{renderContent()}</div>
      </IonContent>
    </IonPage>
  );
}
