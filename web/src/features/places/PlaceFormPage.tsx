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
import { alertCircleOutline, lockClosedOutline, trashOutline } from 'ionicons/icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { toUserMessage } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { EmptyState } from '../../shared/components/EmptyState';
import { PriceRangeInput, type PriceRangeValue } from '../../shared/components/PriceRangeInput';
import { StarRatingInput } from '../../shared/components/StarRatingInput';
import type { LatLng } from '../../shared/geo/distance';
import { NOTE_MAX_LENGTH } from '../../shared/hooks/useNoteAlert';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { useReturnToPage } from '../../shared/hooks/useReturnToPage';
import { hasSameIds } from '../../shared/lists/idLists';
import { useAuth } from '../auth/useAuth';
import { CategoryPicker } from '../categories/CategoryPicker';
import { ConnectionBanner } from '../connection/ConnectionBanner';
import { SAVE_BLOCKED_TEXT } from '../connection/connectionText';
import { useConnection } from '../connection/useConnection';
import { NewPlaceDuplicateHint } from '../duplicates/NewPlaceDuplicateHint';
import { extractFromMapsLink } from '../maps-link/mapsLinkService';
import type { ParsedMapsLink } from '../maps-link/parseGoogleMapsUrl';
import { PasteMapsLinkButton } from '../maps-link/PasteMapsLinkButton';
import { useMapsLinkErrorText } from '../maps-link/useMapsLinkErrorText';
import { OpeningHoursEditor } from '../opening-hours/OpeningHoursEditor';
import { useMyProposals, useSubmitEditProposal } from '../proposals/proposalQueries';
import { getPlaceProposalActions } from '../proposals/proposalState';
import { canEditPlace } from '../roles/permissions';
import { useMyRole } from '../roles/roleQueries';
import {
  dropHiddenTagIds,
  formTags,
  hasPurpose,
  isMissingPurpose,
  type PlaceFacets,
} from '../tags/facets';
import { useTags } from '../tags/tagQueries';
import { FieldError } from './FieldError';
import { buildCreateDefaults, buildEditDefaults } from './placeFormDefaults';
import { PlaceFormFacets } from './PlaceFormFacets';
import { PlaceFormLocation } from './PlaceFormLocation';
import { PlaceFormMessagePage } from './PlaceFormMessagePage';
import { PlaceFormPhotos } from './PlaceFormPhotos';
import { useCreatePlace, useDeletePlace, useUpdatePlace } from './placeQueries';
import { QUERY_KEYS } from './queryKeys';
import { getPlace } from './placeRepository';
import {
  placeFormSchema,
  placeFormSchemaWithLocation,
  withPurposeRule,
  type PlaceFormValues,
} from './placeSchema';
import type { PhotoUploadProgress, SavePlaceResult } from './placeService';
import { PLACE_STATUS_OPTIONS } from './placeStatusOptions';
import { SinglePlaceLoadState } from './SinglePlaceLoadState';
import type { PlaceStatus } from './types';
import { useNewPlaceDraft } from './useNewPlaceDraft';
import { usePlaceFormPhotos } from './usePlaceFormPhotos';
import { useScrollToFirstError } from './useScrollToFirstError';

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

/** Quán mới: chưa có nhóm hay lựa chọn nào lúc mở form. */
const NO_FACETS: PlaceFacets = { categoryIds: [], tagIds: [] };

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
 * - Vị trí: quán mới và quán đang có vị trí thì bắt buộc; quán cũ chưa có thì không (P31, P32
 *   PLAN-Y2.md). Mục đích cũng vậy (P8 PLAN-Y8.md).
 * - Bấm Lưu mà có lỗi thì trang cuộn tới lỗi trên cùng (P14 PLAN-Y8.md).
 * - Thêm quán: nhắc khi giống quán đã có (P24 PLAN-Y11.md). Lưu lại sau lỗi thì dùng lại mã quán của lần
 *   trước, nên không ra hai quán (P26). Bỏ hoặc lưu xong rồi mở lại thì form trống; vuốt về rồi mở lại
 *   ngay thì còn nguyên (P7, P8 PLAN-VUOT-VE.md).
 * - Đang mất mạng hoặc máy chủ nghỉ thì kiểm lại trước khi lưu, vẫn không được thì báo và giữ form (P38).
 */
export function PlaceFormPage({ mode }: PlaceFormPageProps): React.JSX.Element {
  const { id } = useParams<{ id?: string }>();
  const needsExistingPlace = mode !== 'create';
  const navigate = useNavigate();
  const returnToPage = useReturnToPage();
  const isOnline = useOnlineStatus();
  const { status: connectionStatus, recheck } = useConnection();
  const mapsLinkErrorText = useMapsLinkErrorText();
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
  const [isCheckingServer, setIsCheckingServer] = useState(false);
  const [proposalNote, setProposalNote] = useState('');
  const [noCoordsHint, setNoCoordsHint] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ index: number; total: number } | null>(
    null,
  );
  const [hasInitializedEdit, setHasInitializedEdit] = useState(false);
  /** Nhóm và lựa chọn của quán lúc mở form (P11 PLAN-Y8.md). */
  const [openedFacets, setOpenedFacets] = useState<PlaceFacets>(NO_FACETS);

  const formRef = useRef<HTMLDivElement>(null);
  const isLocationRequired =
    !needsExistingPlace || (existingPlaceQuery.data?.latitude ?? null) !== null;

  const tagsQuery = useTags();
  const allTags = tagsQuery.data;
  const isPurposeRequired =
    !needsExistingPlace || (allTags !== undefined && hasPurpose(openedFacets.tagIds, allTags));

  const resolver = useMemo(() => {
    return zodResolver(
      withPurposeRule(
        isLocationRequired ? placeFormSchemaWithLocation : placeFormSchema,
        ({ categoryIds, tagIds }) =>
          isPurposeRequired &&
          isMissingPurpose(tagIds, allTags && formTags(allTags, categoryIds, openedFacets)),
        allTags ? 'Chọn ít nhất một mục đích' : 'Chưa tải được danh sách mục đích',
      ),
    );
  }, [isLocationRequired, isPurposeRequired, allTags, openedFacets]);

  const { control, handleSubmit, formState, getValues, setValue, trigger, watch, reset } =
    useForm<PlaceFormValues>({
      resolver,
      defaultValues: buildCreateDefaults(),
      // Trang tự cuộn tới lỗi; để thư viện chọn ô lỗi thì bàn phím bật lên (P14 PLAN-Y8.md).
      shouldFocusError: false,
    });
  const draft = useNewPlaceDraft(clearForm);

  // Nạp dữ liệu form khi vào chế độ sửa / đề xuất (chỉ một lần, ngay khi tải xong địa điểm).
  useEffect(() => {
    if (needsExistingPlace && !hasInitializedEdit && existingPlaceQuery.data) {
      reset(buildEditDefaults(existingPlaceQuery.data));
      setInitialPhotos(existingPlaceQuery.data.photos);
      setOpenedFacets({
        categoryIds: existingPlaceQuery.data.categoryIds,
        tagIds: existingPlaceQuery.data.tagIds,
      });
      setHasInitializedEdit(true);
    }
  }, [needsExistingPlace, hasInitializedEdit, existingPlaceQuery.data, reset, setInitialPhotos]);

  const latitude = watch('latitude');
  const longitude = watch('longitude');
  const priceMinVnd = watch('priceMinVnd');
  const priceMaxVnd = watch('priceMaxVnd');
  const categoryIds = watch('categoryIds');

  const { dirtyFields, isSubmitted, submitCount } = formState;
  useScrollToFirstError(formRef, submitCount);

  // Danh sách lựa chọn vừa tải xong sau lần bấm Lưu đầu thì kiểm lại Mục đích.
  useEffect(() => {
    if (isSubmitted) {
      void trigger('tagIds');
    }
  }, [allTags, isSubmitted, trigger]);

  const hasUnsavedChanges = formState.isDirty || photos.hasPhotoChanges;
  const isSaving = createPlace.isPending || updatePlace.isPending || submitProposal.isPending;
  const showPersonalFields = mode !== 'propose';
  const isBusy = isSaving || isCheckingServer;
  const savingText = mode === 'propose' ? 'Đang gửi…' : 'Đang lưu…';

  /** Đưa form thêm quán về trống. Phần còn lại của trang dựng lại theo `key` của `IonContent`. */
  function clearForm(): void {
    reset(buildCreateDefaults());
    photos.clearPhotos();
    setNoCoordsHint(false);
  }

  function loadingText(): string {
    if (isCheckingServer && !isSaving) {
      return 'Đang kiểm tra máy chủ…';
    }
    return uploadProgress
      ? `${savingText} Đang tải ảnh ${uploadProgress.index + 1}/${uploadProgress.total}`
      : savingText;
  }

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
    confirmDiscardIfNeeded(() => {
      if (mode === 'create') {
        draft.close();
      }
      navigate(-1);
    });
  }

  /**
   * Ghi vị trí vào form; `null` là xoá. Lỗi nằm ở `latitude` nên ghi nó sau cùng rồi kiểm lại: có vị
   * trí mới thì luôn kiểm, để câu báo lỗi mất đi cả khi vị trí về sau lúc bấm Lưu (P43 PLAN-Y2.md);
   * xoá vị trí thì chỉ báo lỗi khi đã bấm Lưu.
   */
  function setLocation(location: LatLng | null): void {
    setValue('longitude', location?.longitude ?? null, { shouldDirty: true });
    setValue('latitude', location?.latitude ?? null, {
      shouldDirty: true,
      shouldValidate: location !== null || isSubmitted,
    });
  }

  /**
   * Áp dụng D21: chỉ điền tên/địa chỉ nếu ô đang trống; luôn điền toạ độ,
   * link, mã địa điểm khi link phân tích được có các giá trị đó.
   */
  function applyParsedLink(parsed: ParsedMapsLink): void {
    if (!draft.isCurrent()) {
      return;
    }
    if (!getValues('name') && parsed.name) {
      setValue('name', parsed.name, { shouldDirty: true });
    }
    if (!getValues('address') && parsed.address) {
      setValue('address', parsed.address, { shouldDirty: true });
    }
    const hasCoords = parsed.latitude !== undefined && parsed.longitude !== undefined;
    if (parsed.latitude !== undefined && parsed.longitude !== undefined) {
      setLocation({ latitude: parsed.latitude, longitude: parsed.longitude });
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
        message: await mapsLinkErrorText(error),
        duration: TOAST_DURATION_MS,
        color: 'danger',
      });
    }
  }

  function handleLocationChange(location: LatLng | null): void {
    if (!draft.isCurrent()) {
      return;
    }
    setLocation(location);
    if (location) {
      setNoCoordsHint(false);
    }
  }

  /** Gọi đúng hàm lưu theo chế độ; trả id quán và các ảnh không thêm được. */
  async function saveByMode(
    input: PlaceFormValues,
    onProgress: PhotoUploadProgress,
  ): Promise<SavePlaceResult> {
    const changes = { input, newPhotos: newPhotoFiles, removedPhotos, onProgress };
    if (mode === 'propose' && id) {
      const note = proposalNote.trim() || null;
      const result = await submitProposal.mutateAsync({ placeId: id, note, ...changes });
      return { placeId: id, photoErrors: result.photoErrors };
    }
    if (mode === 'edit' && id) {
      return updatePlace.mutateAsync({ id, ...changes });
    }
    return createPlace.mutateAsync({
      placeId: draft.placeId,
      input,
      photos: newPhotoFiles,
      onProgress,
    });
  }

  /** Đổi nhóm thì các Mục đích hợp lệ đổi theo, nên kiểm lại nếu đã bấm Lưu. */
  function handleCategoriesChanged(): void {
    if (isSubmitted) {
      void trigger('tagIds');
    }
  }

  /**
   * Có gì để đề xuất không. Nhóm và lựa chọn so theo tập id của dữ liệu sắp gửi, vì bật rồi tắt lại,
   * hoặc chọn rồi bị ẩn theo nhóm, thì không phải là thay đổi.
   */
  function hasChangesToPropose(input: PlaceFormValues): boolean {
    const hasOtherChanges = Object.keys(dirtyFields).some(
      (field) => field !== 'categoryIds' && field !== 'tagIds',
    );
    return (
      hasOtherChanges ||
      photos.hasPhotoChanges ||
      !hasSameIds(input.categoryIds, openedFacets.categoryIds) ||
      !hasSameIds(input.tagIds, openedFacets.tagIds)
    );
  }

  /**
   * Nhận dữ liệu đã hợp lệ của form. Đang biết là mất mạng hoặc máy chủ nghỉ thì kiểm lại trước, vẫn không
   * được thì báo và không tải ảnh lên (P38 PLAN-Y11.md). Nút Lưu khoá liền từ lúc kiểm tới lúc lưu xong.
   *
   * @returns `true` nếu đã lưu hoặc gửi xong.
   */
  async function onSubmit(values: PlaceFormValues): Promise<boolean> {
    setIsCheckingServer(connectionStatus !== 'online');
    try {
      const status = connectionStatus === 'online' ? 'online' : await recheck();
      if (status !== 'online') {
        void presentAlert({
          header: 'Chưa lưu được',
          message: SAVE_BLOCKED_TEXT[status],
          buttons: ['Đóng'],
        });
        return false;
      }
      return await submitValues(values);
    } finally {
      setIsCheckingServer(false);
    }
  }

  /**
   * Bấm Lưu. Chờ `handleSubmit` chạy hết rồi mới báo lần thêm đã xong: bước cuối của nó ghi "đã bấm Lưu"
   * vào form, xoá trắng trước bước đó thì form mới báo lỗi đỏ khi vừa gõ.
   */
  async function handleSave(): Promise<void> {
    let isSaved = false;
    await handleSubmit(async (values) => {
      isSaved = await onSubmit(values);
    })();
    if (isSaved && mode === 'create') {
      draft.close();
    }
  }

  /** Lưu dữ liệu theo chế độ và rời form; trả `true` nếu đã lưu hoặc gửi xong. */
  async function submitValues(values: PlaceFormValues): Promise<boolean> {
    const knownTags = allTags ?? [];
    const shownTags = formTags(knownTags, values.categoryIds, openedFacets);
    const input = { ...values, tagIds: dropHiddenTagIds(values.tagIds, shownTags, knownTags) };
    if (mode === 'propose' && !hasChangesToPropose(input)) {
      void presentAlert({
        header: FORM_TITLES.propose,
        message: 'Chưa có thay đổi nào để đề xuất.',
        buttons: ['Đóng'],
      });
      return false;
    }
    setUploadProgress(newPhotoFiles.length > 0 ? { index: 0, total: newPhotoFiles.length } : null);
    const onProgress: PhotoUploadProgress = (fileIndex) => {
      setUploadProgress({ index: fileIndex, total: newPhotoFiles.length });
    };
    try {
      const result = await saveByMode(input, onProgress);

      if (result.photoErrors.length > 0) {
        void presentToast({
          message: `${result.photoErrors.length} ảnh không thêm được.`,
          duration: TOAST_DURATION_MS,
          color: 'warning',
        });
      }
      if (result.keptApproved) {
        void presentAlert({
          header: FORM_TITLES.create,
          message:
            'Quán này đã được lưu và duyệt từ lần trước. Muốn đổi gì thì mở quán để đề xuất sửa.',
          buttons: ['Đóng'],
        });
      }
      if (mode === 'propose') {
        void presentToast({
          message: 'Đã gửi đề xuất. Quản lý sẽ xem và duyệt.',
          duration: TOAST_DURATION_MS,
        });
      }
      returnToPage(`/places/${result.placeId}`);
      return true;
    } catch (error) {
      logger.error(mode === 'propose' ? 'submit_proposal_failed' : 'save_place_failed', {});
      void presentAlert({
        header: 'Không lưu được',
        message: toUserMessage(error),
        buttons: ['Đóng'],
      });
      return false;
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
      return loadedPlace ? (
        <p className="wtg-caption">Đang tải…</p>
      ) : (
        <SinglePlaceLoadState
          error={existingPlaceQuery.error}
          onRetry={() => void existingPlaceQuery.refetch()}
        />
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
              disabled={!isOnline || isBusy}
              onClick={() => void handleSave()}
            >
              {mode === 'propose' ? 'Gửi' : 'Lưu'}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      {/* Bắt đầu lần thêm mới thì dựng lại phần này, để nút giá, nút giờ, ngày đặc biệt và chỗ cuộn cũng
          về ban đầu. Chỉ xảy ra khi trang đang bị che. */}
      <IonContent key={draft.placeId}>
        <ConnectionBanner />
        <div className="wtg-page" ref={formRef}>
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

          <PlaceFormLocation
            isRequired={isLocationRequired}
            getAddress={() => getValues('address')}
            latitude={latitude}
            longitude={longitude}
            showNoCoordsHint={noCoordsHint}
            errorMessage={formState.errors.latitude?.message}
            onChange={handleLocationChange}
          />
          {mode === 'create' && <NewPlaceDuplicateHint control={control} placeId={draft.placeId} />}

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
                <CategoryPicker
                  value={field.value}
                  onChange={(ids) => {
                    if (!draft.isCurrent()) {
                      return;
                    }
                    field.onChange(ids);
                    handleCategoriesChanged();
                  }}
                />
              )}
            />
            <FieldError message={formState.errors.categoryIds?.message} />
          </div>

          <Controller
            control={control}
            name="tagIds"
            render={({ field }) => (
              <PlaceFormFacets
                tags={allTags && formTags(allTags, categoryIds, openedFacets)}
                hasLoadError={tagsQuery.isError && !tagsQuery.isFetching}
                onRetry={() => void tagsQuery.refetch()}
                hasCategory={categoryIds.length > 0}
                value={field.value}
                onChange={field.onChange}
                isPurposeRequired={isPurposeRequired}
                errorMessage={formState.errors.tagIds?.message}
              />
            )}
          />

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
            <FieldError
              message={`${formState.errors.openingHours.message} — kiểm tra các khung giờ bị trùng nhau hoặc sai định dạng.`}
            />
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

      <IonLoading isOpen={isBusy} message={loadingText()} />
    </IonPage>
  );
}
