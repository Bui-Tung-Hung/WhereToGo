import { zodResolver } from '@hookform/resolvers/zod';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonLoading,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonTextarea,
  IonTitle,
  IonToolbar,
  useIonAlert,
  useIonToast,
  type InputCustomEvent,
  type SegmentCustomEvent,
  type TextareaCustomEvent,
} from '@ionic/react';
import { useQuery } from '@tanstack/react-query';
import {
  alertCircleOutline,
  closeOutline,
  locateOutline,
  lockClosedOutline,
  trashOutline,
} from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { toUserMessage } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { EmptyState } from '../../shared/components/EmptyState';
import { PriceRangeInput, type PriceRangeValue } from '../../shared/components/PriceRangeInput';
import { StarRatingInput } from '../../shared/components/StarRatingInput';
import { NOTE_MAX_LENGTH } from '../../shared/hooks/useNoteAlert';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { useAuth } from '../auth/useAuth';
import { CategoryPicker } from '../categories/CategoryPicker';
import { getCurrentPosition } from '../location/geolocation';
import { extractFromMapsLink } from '../maps-link/mapsLinkService';
import type { ParsedMapsLink } from '../maps-link/parseGoogleMapsUrl';
import { PasteMapsLinkButton } from '../maps-link/PasteMapsLinkButton';
import { createDefaultWeek } from '../opening-hours/openingHours';
import { OpeningHoursEditor } from '../opening-hours/OpeningHoursEditor';
import { useMyProposals, useSubmitEditProposal } from '../proposals/proposalQueries';
import { getPlaceProposalActions } from '../proposals/proposalState';
import { canEditPlace } from '../roles/permissions';
import { useMyRole } from '../roles/roleQueries';
import { TagPicker } from '../tags/TagPicker';
import { PlaceFormMessagePage } from './PlaceFormMessagePage';
import { PlaceFormPhotos } from './PlaceFormPhotos';
import { useCreatePlace, useDeletePlace, useUpdatePlace } from './placeQueries';
import { QUERY_KEYS } from './queryKeys';
import { getPlace } from './placeRepository';
import { placeFormSchema, type PlaceFormValues } from './placeSchema';
import type { PhotoUploadProgress, SavePlaceResult } from './placeService';
import { PLACE_STATUS_OPTIONS } from './placeStatusOptions';
import type { PlaceStatus, PlaceWithRelations } from './types';
import { usePlaceFormPhotos } from './usePlaceFormPhotos';

const NOTES_MAX_LENGTH = 5000;
const STORY_MAX_LENGTH = 5000;
const TOAST_DURATION_MS = 3000;

/** Chế độ của form địa điểm, do route truyền vào (P16 PLAN-SELFHOST-2C.md). */
export type PlaceFormMode = 'create' | 'edit' | 'propose';

/** Tiêu đề trang theo chế độ. */
const FORM_TITLES: Record<PlaceFormMode, string> = {
  create: 'Địa điểm mới',
  edit: 'Sửa địa điểm',
  propose: 'Đề xuất sửa',
};

/** Giá trị mặc định khi tạo địa điểm mới (D18: mặc định giờ 08:00–22:00 mọi ngày). */
function buildCreateDefaults(): PlaceFormValues {
  return {
    name: '',
    address: null,
    latitude: null,
    longitude: null,
    googleMapsUrl: null,
    googlePlaceRef: null,
    rating: null,
    priceMinVnd: null,
    priceMaxVnd: null,
    notes: null,
    story: null,
    status: 'not_visited',
    openingHours: createDefaultWeek(),
    tagIds: [],
    categoryIds: [],
  };
}

/** Giá trị mặc định khi sửa, từ dữ liệu địa điểm đã tải. */
function buildEditDefaults(place: PlaceWithRelations): PlaceFormValues {
  return {
    name: place.name,
    address: place.address,
    latitude: place.latitude,
    longitude: place.longitude,
    googleMapsUrl: place.googleMapsUrl,
    googlePlaceRef: place.googlePlaceRef,
    rating: place.rating,
    priceMinVnd: place.priceMinVnd,
    priceMaxVnd: place.priceMaxVnd,
    notes: place.notes,
    story: place.story,
    status: place.status,
    openingHours: place.openingHours,
    tagIds: place.tagIds,
    categoryIds: place.categoryIds,
  };
}

/** Dòng báo lỗi dưới một ô của form; không có lỗi thì không vẽ gì. */
function FieldError({ message }: { message?: string }): React.JSX.Element | null {
  if (!message) {
    return null;
  }
  return (
    <p className="wtg-caption" style={{ color: 'var(--ion-color-danger)' }}>
      {message}
    </p>
  );
}

export interface PlaceFormPageProps {
  /** `create` = `/places/new`, `edit` = `/places/:id/edit`, `propose` = `/places/:id/propose`. */
  mode: PlaceFormMode;
}

/**
 * Tạo / sửa / đề xuất sửa một địa điểm (mục 6.6 PLAN.md; P6, P16 PLAN-SELFHOST-2C.md). Chế độ do
 * route truyền vào bằng `mode`. Trạng thái, sao, ghi chú là phần riêng của người đang đăng nhập.
 * - Sửa: ai không sửa được quán (P6, P16 PLAN-SELFHOST-2A.md) thấy thông báo thay vì form.
 * - Đề xuất sửa: không có phần riêng và nút xoá, có "Ghi chú cho quản lý", nút "Gửi"; sửa thẳng
 *   được thì chuyển sang trang sửa; quán chưa duyệt, đã xoá, hoặc đã có đề xuất sửa đang chờ của
 *   mình thì thấy thông báo.
 */
export function PlaceFormPage({ mode }: PlaceFormPageProps): React.JSX.Element {
  const { id } = useParams<{ id?: string }>();
  const needsExistingPlace = mode !== 'create';
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();
  const { user } = useAuth();
  const { data: role } = useMyRole();

  // Không dùng `usePlace` (mục 6.6, placeQueries.ts) trực tiếp ở đây để tránh
  // fetch lãng phí khi đang ở chế độ tạo mới (`usePlace` không nhận `enabled`).
  const existingPlaceQuery = useQuery({
    queryKey: QUERY_KEYS.place(id ?? ''),
    queryFn: () => getPlace(id as string),
    enabled: needsExistingPlace,
  });

  const createPlace = useCreatePlace();
  const updatePlace = useUpdatePlace();
  const deletePlaceMutation = useDeletePlace();
  const submitProposal = useSubmitEditProposal();
  const { data: myProposals = [] } = useMyProposals({ enabled: mode === 'propose' });

  const photos = usePlaceFormPhotos();
  const { setInitialPhotos, newPhotoFiles, removedPhotos } = photos;
  const [proposalNote, setProposalNote] = useState('');
  const [noCoordsHint, setNoCoordsHint] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ index: number; total: number } | null>(
    null,
  );
  const [hasInitializedEdit, setHasInitializedEdit] = useState(false);

  const { control, handleSubmit, formState, getValues, setValue, watch, reset } =
    useForm<PlaceFormValues>({
      resolver: zodResolver(placeFormSchema),
      defaultValues: buildCreateDefaults(),
    });

  // Nạp dữ liệu form khi vào chế độ sửa / đề xuất (chỉ một lần, ngay khi tải xong địa điểm).
  useEffect(() => {
    if (needsExistingPlace && !hasInitializedEdit && existingPlaceQuery.data) {
      reset(buildEditDefaults(existingPlaceQuery.data));
      setInitialPhotos(existingPlaceQuery.data.photos);
      setHasInitializedEdit(true);
    }
  }, [needsExistingPlace, hasInitializedEdit, existingPlaceQuery.data, reset, setInitialPhotos]);

  const latitude = watch('latitude');
  const longitude = watch('longitude');
  const priceMinVnd = watch('priceMinVnd');
  const priceMaxVnd = watch('priceMaxVnd');

  const hasUnsavedChanges = formState.isDirty || photos.hasPhotoChanges;
  const isSaving = createPlace.isPending || updatePlace.isPending || submitProposal.isPending;
  const showPersonalFields = mode !== 'propose';
  const savingText = mode === 'propose' ? 'Đang gửi…' : 'Đang lưu…';

  function confirmDiscardIfNeeded(onConfirm: () => void): void {
    if (!hasUnsavedChanges) {
      onConfirm();
      return;
    }
    void presentAlert({
      header: 'Bỏ thay đổi?',
      message: 'Các thay đổi chưa lưu sẽ mất.',
      buttons: [
        { text: 'Tiếp tục sửa', role: 'cancel' },
        { text: 'Bỏ thay đổi', role: 'destructive', handler: onConfirm },
      ],
    });
  }

  function handleCancel(): void {
    confirmDiscardIfNeeded(() => navigate(-1));
  }

  /**
   * Áp dụng D21: chỉ điền tên/địa chỉ nếu ô đang trống; luôn điền toạ độ,
   * link, mã địa điểm khi link phân tích được có các giá trị đó.
   */
  function applyParsedLink(parsed: ParsedMapsLink): void {
    if (!getValues('name') && parsed.name) {
      setValue('name', parsed.name, { shouldDirty: true });
    }
    if (!getValues('address') && parsed.address) {
      setValue('address', parsed.address, { shouldDirty: true });
    }
    const hasCoords = parsed.latitude !== undefined && parsed.longitude !== undefined;
    if (parsed.latitude !== undefined && parsed.longitude !== undefined) {
      setValue('latitude', parsed.latitude, { shouldDirty: true });
      setValue('longitude', parsed.longitude, { shouldDirty: true });
    }
    setValue('googleMapsUrl', parsed.url, { shouldDirty: true });
    if (parsed.placeRef !== undefined) {
      setValue('googlePlaceRef', parsed.placeRef, { shouldDirty: true });
    }
    setNoCoordsHint(!hasCoords && getValues('latitude') === null);
  }

  async function handleMapsUrlBlur(): Promise<void> {
    const raw = getValues('googleMapsUrl');
    if (!raw || !raw.trim()) {
      return;
    }
    try {
      const parsed = await extractFromMapsLink(raw);
      applyParsedLink(parsed);
    } catch (error) {
      void presentToast({
        message: toUserMessage(error),
        duration: TOAST_DURATION_MS,
        color: 'danger',
      });
    }
  }

  async function handleUseCurrentLocation(): Promise<void> {
    setIsLocating(true);
    try {
      // D25: luôn ghi đè toạ độ đang có, không hỏi lại.
      const position = await getCurrentPosition();
      setValue('latitude', position.latitude, { shouldDirty: true });
      setValue('longitude', position.longitude, { shouldDirty: true });
      setNoCoordsHint(false);
    } catch (error) {
      void presentAlert({ header: 'Lỗi', message: toUserMessage(error), buttons: ['Đóng'] });
    } finally {
      setIsLocating(false);
    }
  }

  function handleClearLocation(): void {
    setValue('latitude', null, { shouldDirty: true });
    setValue('longitude', null, { shouldDirty: true });
  }

  /** Gọi đúng hàm lưu theo chế độ; trả id quán và các ảnh không thêm được. */
  async function saveByMode(
    values: PlaceFormValues,
    onProgress: PhotoUploadProgress,
  ): Promise<SavePlaceResult> {
    const changes = { input: values, newPhotos: newPhotoFiles, removedPhotos, onProgress };
    if (mode === 'propose' && id) {
      const note = proposalNote.trim() || null;
      const result = await submitProposal.mutateAsync({ placeId: id, note, ...changes });
      return { placeId: id, photoErrors: result.photoErrors };
    }
    if (mode === 'edit' && id) {
      return updatePlace.mutateAsync({ id, ...changes });
    }
    return createPlace.mutateAsync({ input: values, photos: newPhotoFiles, onProgress });
  }

  async function onSubmit(values: PlaceFormValues): Promise<void> {
    if (mode === 'propose' && !hasUnsavedChanges) {
      void presentAlert({
        header: FORM_TITLES.propose,
        message: 'Chưa có thay đổi nào để đề xuất.',
        buttons: ['Đóng'],
      });
      return;
    }
    setUploadProgress(newPhotoFiles.length > 0 ? { index: 0, total: newPhotoFiles.length } : null);
    const onProgress: PhotoUploadProgress = (fileIndex) => {
      setUploadProgress({ index: fileIndex, total: newPhotoFiles.length });
    };
    try {
      const result = await saveByMode(values, onProgress);

      if (result.photoErrors.length > 0) {
        void presentToast({
          message: `${result.photoErrors.length} ảnh không thêm được.`,
          duration: TOAST_DURATION_MS,
          color: 'warning',
        });
      }
      if (mode === 'propose') {
        void presentToast({
          message: 'Đã gửi đề xuất. Quản lý sẽ xem và duyệt.',
          duration: TOAST_DURATION_MS,
        });
      }
      navigate(`/places/${result.placeId}`, { replace: true });
    } catch (error) {
      logger.error(mode === 'propose' ? 'submit_proposal_failed' : 'save_place_failed', {});
      void presentAlert({
        header: 'Không lưu được',
        message: toUserMessage(error),
        buttons: ['Đóng'],
      });
    } finally {
      setUploadProgress(null);
    }
  }

  function handleDelete(): void {
    const current = existingPlaceQuery.data;
    if (!current) {
      return;
    }
    void presentAlert({
      header: 'Xoá địa điểm',
      message: `Xoá "${current.name}"? Quản lý có thể khôi phục lại địa điểm này.`,
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        {
          text: 'Xoá',
          role: 'destructive',
          handler: () => {
            void (async () => {
              try {
                await deletePlaceMutation.mutateAsync(current.id);
                navigate('/home', { replace: true });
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

  const formTitle = FORM_TITLES[mode];
  const goBack = (): void => navigate(-1);
  const loadedPlace = existingPlaceQuery.data;
  const canEditLoaded =
    !!loadedPlace && role !== undefined && canEditPlace(loadedPlace, role, user?.id ?? null);

  /** Nội dung trang báo thay cho form (P6, P16 PLAN-SELFHOST-2C.md); `null` khi hiện form. */
  function renderBlockedMessage(): React.JSX.Element | null {
    if (needsExistingPlace && !hasInitializedEdit) {
      return existingPlaceQuery.isError ? (
        <EmptyState
          icon={alertCircleOutline}
          title="Không tải được địa điểm"
          message={toUserMessage(existingPlaceQuery.error)}
        />
      ) : (
        <p className="wtg-caption">Đang tải…</p>
      );
    }
    if (!needsExistingPlace || !loadedPlace || role === undefined || canEditLoaded) {
      return null;
    }
    if (mode === 'edit') {
      return (
        <EmptyState
          icon={lockClosedOutline}
          title="Bạn không sửa được địa điểm này"
          message="Bạn vẫn sửa được đánh giá của mình ở trang chi tiết địa điểm."
          action={{ label: 'Quay lại', onClick: goBack }}
        />
      );
    }
    const actions = getPlaceProposalActions(loadedPlace, false, myProposals);
    if (actions.kind === 'hidden') {
      return (
        <EmptyState
          icon={lockClosedOutline}
          title="Không đề xuất sửa được quán này"
          message="Chỉ đề xuất được cho quán đã duyệt và chưa bị xoá."
        />
      );
    }
    const pendingEditId = actions.pendingEditId;
    return pendingEditId === null ? null : (
      <EmptyState
        icon={alertCircleOutline}
        title="Bạn đã có một đề xuất sửa đang chờ"
        message="Mỗi quán chỉ có một đề xuất sửa đang chờ của bạn."
        action={{
          label: 'Xem đề xuất',
          onClick: () => navigate(`/proposals/${pendingEditId}`, { replace: true }),
        }}
      />
    );
  }

  if (mode === 'propose' && hasInitializedEdit && canEditLoaded) {
    return <Navigate to={`/places/${id}/edit`} replace />;
  }
  const blockedMessage = renderBlockedMessage();
  if (blockedMessage) {
    return (
      <IonPage>
        <PlaceFormMessagePage title={formTitle} onCancel={goBack}>
          {blockedMessage}
        </PlaceFormMessagePage>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton className="wtg-tap-target" onClick={handleCancel}>
              Huỷ
            </IonButton>
          </IonButtons>
          <IonTitle>{formTitle}</IonTitle>
          <IonButtons slot="end">
            <IonButton
              className="wtg-tap-target"
              strong
              disabled={!isOnline || isSaving}
              onClick={() => void handleSubmit(onSubmit)()}
            >
              {mode === 'propose' ? 'Gửi' : 'Lưu'}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="wtg-page">
          <div className="wtg-group">
            <p className="wtg-group-title">Google Maps</p>
            <PasteMapsLinkButton onParsed={applyParsedLink} />
            <Controller
              control={control}
              name="googleMapsUrl"
              render={({ field }) => (
                <IonInput
                  style={{ marginTop: 8 }}
                  label="Link Google Maps"
                  labelPlacement="stacked"
                  value={field.value ?? ''}
                  onIonInput={(event: InputCustomEvent) =>
                    field.onChange(event.detail.value || null)
                  }
                  onIonBlur={() => {
                    field.onBlur();
                    void handleMapsUrlBlur();
                  }}
                />
              )}
            />
            <FieldError message={formState.errors.googleMapsUrl?.message} />
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Tên *</p>
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <IonInput
                  label="Tên"
                  labelPlacement="stacked"
                  value={field.value}
                  onIonInput={(event: InputCustomEvent) => field.onChange(event.detail.value ?? '')}
                  onIonBlur={field.onBlur}
                />
              )}
            />
            <FieldError message={formState.errors.name?.message} />
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Địa chỉ</p>
            <Controller
              control={control}
              name="address"
              render={({ field }) => (
                <IonTextarea
                  label="Địa chỉ"
                  labelPlacement="stacked"
                  autoGrow
                  value={field.value ?? ''}
                  onIonInput={(event: TextareaCustomEvent) =>
                    field.onChange(event.detail.value || null)
                  }
                  onIonBlur={field.onBlur}
                />
              )}
            />
            <FieldError message={formState.errors.address?.message} />
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Vị trí</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <IonButton
                className="wtg-tap-target"
                fill="outline"
                type="button"
                disabled={isLocating}
                onClick={() => void handleUseCurrentLocation()}
              >
                <IonIcon icon={locateOutline} slot="start" aria-hidden="true" />
                Dùng vị trí hiện tại
              </IonButton>
              {latitude !== null && longitude !== null && (
                <IonButton
                  className="wtg-tap-target"
                  fill="clear"
                  color="danger"
                  type="button"
                  onClick={handleClearLocation}
                >
                  <IonIcon icon={closeOutline} slot="start" aria-hidden="true" />
                  Xoá vị trí
                </IonButton>
              )}
            </div>
            {latitude !== null && longitude !== null && (
              <p className="wtg-caption" style={{ marginTop: 8 }}>
                {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </p>
            )}
            {noCoordsHint && latitude === null && (
              <p className="wtg-caption" style={{ marginTop: 8, color: 'var(--ion-color-medium)' }}>
                Link này không có toạ độ — bấm "Dùng vị trí hiện tại" khi đang ở đó, hoặc dán link
                chia sẻ từ màn hình Chỉ đường.
              </p>
            )}
            <FieldError message={formState.errors.latitude?.message} />
          </div>

          <PlaceFormPhotos
            existingPhotos={photos.existingPhotos}
            newPhotoFiles={newPhotoFiles}
            previewUrls={photos.previewUrls}
            onPick={photos.pickPhotos}
            onRemoveNew={photos.removeNewPhoto}
            onRemoveExisting={photos.removeExistingPhoto}
          />

          <div className="wtg-group">
            <p className="wtg-group-title">Nhóm *</p>
            <Controller
              control={control}
              name="categoryIds"
              render={({ field }) => (
                <CategoryPicker value={field.value} onChange={field.onChange} />
              )}
            />
            <FieldError message={formState.errors.categoryIds?.message} />
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Nhãn</p>
            <Controller
              control={control}
              name="tagIds"
              render={({ field }) => <TagPicker value={field.value} onChange={field.onChange} />}
            />
          </div>

          {showPersonalFields && (
            <>
              <div className="wtg-group">
                <p className="wtg-group-title">Trạng thái của bạn</p>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <IonSegment
                      value={field.value}
                      onIonChange={(event: SegmentCustomEvent) =>
                        field.onChange(event.detail.value as PlaceStatus)
                      }
                    >
                      {PLACE_STATUS_OPTIONS.map((option) => (
                        <IonSegmentButton key={option.value} value={option.value}>
                          <IonLabel>{option.label}</IonLabel>
                        </IonSegmentButton>
                      ))}
                    </IonSegment>
                  )}
                />
              </div>

              <div className="wtg-group">
                <p className="wtg-group-title">Đánh giá của bạn</p>
                <Controller
                  control={control}
                  name="rating"
                  render={({ field }) => (
                    <StarRatingInput value={field.value} onChange={field.onChange} />
                  )}
                />
              </div>
            </>
          )}

          <div className="wtg-group">
            <p className="wtg-group-title">Khoảng giá</p>
            <PriceRangeInput
              min={priceMinVnd}
              max={priceMaxVnd}
              onChange={(value: PriceRangeValue) => {
                setValue('priceMinVnd', value.min, { shouldDirty: true });
                setValue('priceMaxVnd', value.max, { shouldDirty: true });
              }}
            />
            <FieldError message={formState.errors.priceMinVnd?.message} />
          </div>

          <Controller
            control={control}
            name="openingHours"
            render={({ field }) => (
              <OpeningHoursEditor value={field.value} onChange={field.onChange} />
            )}
          />
          {formState.errors.openingHours && (
            <p className="wtg-caption" style={{ color: 'var(--ion-color-danger)' }}>
              {formState.errors.openingHours.message} — kiểm tra các khung giờ bị trùng nhau hoặc
              sai định dạng.
            </p>
          )}

          {showPersonalFields && (
            <div className="wtg-group">
              <p className="wtg-group-title">Ghi chú của bạn</p>
              <Controller
                control={control}
                name="notes"
                render={({ field }) => (
                  <IonTextarea
                    autoGrow
                    maxlength={NOTES_MAX_LENGTH}
                    counter
                    value={field.value ?? ''}
                    onIonInput={(event: TextareaCustomEvent) =>
                      field.onChange(event.detail.value || null)
                    }
                    onIonBlur={field.onBlur}
                  />
                )}
              />
              <FieldError message={formState.errors.notes?.message} />
            </div>
          )}

          <div className="wtg-group">
            <p className="wtg-group-title">Câu chuyện</p>
            <Controller
              control={control}
              name="story"
              render={({ field }) => (
                <IonTextarea
                  autoGrow
                  maxlength={STORY_MAX_LENGTH}
                  counter
                  value={field.value ?? ''}
                  onIonInput={(event: TextareaCustomEvent) =>
                    field.onChange(event.detail.value || null)
                  }
                  onIonBlur={field.onBlur}
                />
              )}
            />
            <FieldError message={formState.errors.story?.message} />
          </div>

          {mode === 'propose' && (
            <div className="wtg-group">
              <p className="wtg-group-title">Ghi chú cho quản lý</p>
              <IonTextarea
                autoGrow
                maxlength={NOTE_MAX_LENGTH}
                counter
                value={proposalNote}
                onIonInput={(event: TextareaCustomEvent) =>
                  setProposalNote(event.detail.value ?? '')
                }
              />
            </div>
          )}

          {mode === 'edit' && isOnline && (
            <div className="wtg-group">
              <IonButton
                className="wtg-tap-target"
                expand="block"
                color="danger"
                fill="outline"
                onClick={handleDelete}
              >
                <IonIcon icon={trashOutline} slot="start" aria-hidden="true" />
                Xoá địa điểm
              </IonButton>
            </div>
          )}
        </div>
      </IonContent>

      <IonLoading
        isOpen={isSaving}
        message={
          uploadProgress
            ? `${savingText} Đang tải ảnh ${uploadProgress.index + 1}/${uploadProgress.total}`
            : savingText
        }
      />
    </IonPage>
  );
}
