import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonTitle,
  IonToolbar,
  useIonAlert,
  type InputCustomEvent,
} from '@ionic/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toUserMessage } from '../../lib/errors';
import { ToggleChip } from '../../shared/components/ToggleChip';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { toggleId } from '../../shared/lists/idLists';
import { nameErrorMessage, validateName } from '../../shared/text/nameValidation';
import { resolveCategoryIcon } from '../categories/categoryIcons';
import { useCategories } from '../categories/categoryQueries';
import { sortCategoriesByCreation } from '../categories/categoryRules';
import { FieldError } from '../places/FieldError';
import type { PlaceWithRelations } from '../places/types';
import { FACETS, findPlacesOnlyWithPurpose, lastPurposeMessage } from './facets';
import { useSaveTag } from './tagQueries';
import type { Tag } from './tagRepository';
import { TAG_NAME_MAX_LENGTH, TAG_NOUN, tagFormSchema, type TagInput } from './tagSchema';

export interface TagEditorFormProps {
  /** Lựa chọn đang sửa; `null` = thêm mới. */
  tag: Tag | null;
  /** Mọi lựa chọn hiện có, để kiểm trùng tên. */
  tags: readonly Tag[];
  /** Mọi địa điểm, để kiểm địa điểm nào mất Mục đích cuối cùng (P6). */
  places: readonly PlaceWithRelations[];
  /** Gọi khi bấm "Huỷ" hoặc lưu xong (nơi gọi đóng sheet). */
  onDone: () => void;
}

const CHIPS_STYLE = { display: 'flex', flexWrap: 'wrap', gap: 8 } as const;

function buildDefaults(tag: Tag | null): TagInput {
  return {
    name: tag?.name ?? '',
    facet: tag?.facet ?? 'purpose',
    categoryIds: tag?.categoryIds ?? [],
  };
}

/**
 * Nội dung sheet thêm/sửa lựa chọn (mục 3.1 PLAN-Y8.md): tên, tầng (chọn một) và các nhóm được hiện
 * (chọn nhiều). Không cho chuyển khỏi tầng Mục đích khi còn quán chỉ có đúng mục đích này (P6).
 * Nút "Lưu" bị khoá khi offline hoặc đang lưu (D13).
 */
export function TagEditorForm({
  tag,
  tags,
  places,
  onDone,
}: TagEditorFormProps): React.JSX.Element {
  const isOnline = useOnlineStatus();
  const [presentAlert] = useIonAlert();
  const { data: categories = [] } = useCategories();
  const saveTag = useSaveTag();
  const { control, handleSubmit, formState, setError } = useForm<TagInput>({
    resolver: zodResolver(tagFormSchema),
    defaultValues: buildDefaults(tag),
  });

  async function onSubmit(input: TagInput): Promise<void> {
    const validation = validateName(
      input.name,
      tags.map((candidate) => candidate.name),
      { maxLength: TAG_NAME_MAX_LENGTH, excludeName: tag?.name },
    );
    if (validation.kind !== 'ok') {
      setError('name', {
        message: nameErrorMessage(validation.kind, TAG_NOUN, TAG_NAME_MAX_LENGTH),
      });
      return;
    }
    if (tag && input.facet !== tag.facet) {
      const onlyHere = findPlacesOnlyWithPurpose(places, tag, tags);
      if (onlyHere.length > 0) {
        setError('facet', { message: lastPurposeMessage(onlyHere.length) });
        return;
      }
    }
    try {
      await saveTag.mutateAsync({ id: tag?.id ?? null, input });
      onDone();
    } catch (error) {
      void presentAlert({ header: 'Lỗi', message: toUserMessage(error), buttons: ['Đóng'] });
    }
  }

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton className="wtg-tap-target" onClick={onDone}>
              Huỷ
            </IonButton>
          </IonButtons>
          <IonTitle>{tag ? 'Sửa lựa chọn' : 'Lựa chọn mới'}</IonTitle>
          <IonButtons slot="end">
            <IonButton
              className="wtg-tap-target"
              strong
              disabled={!isOnline || formState.isSubmitting}
              onClick={() => void handleSubmit(onSubmit)()}
            >
              Lưu
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="wtg-page">
          <div className="wtg-group">
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <IonInput
                  label="Tên"
                  labelPlacement="stacked"
                  maxlength={TAG_NAME_MAX_LENGTH}
                  value={field.value}
                  onIonInput={(event: InputCustomEvent) => field.onChange(event.detail.value ?? '')}
                  onIonBlur={field.onBlur}
                />
              )}
            />
            <FieldError message={formState.errors.name?.message} />
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Tầng</p>
            <Controller
              control={control}
              name="facet"
              render={({ field }) => (
                <div style={CHIPS_STYLE}>
                  {FACETS.map((facet) => (
                    <ToggleChip
                      key={facet.id}
                      label={facet.label}
                      selected={field.value === facet.id}
                      onToggle={() => field.onChange(facet.id)}
                    />
                  ))}
                </div>
              )}
            />
            <FieldError message={formState.errors.facet?.message} />
          </div>

          <div className="wtg-group">
            <p className="wtg-group-title">Nhóm được hiện</p>
            <Controller
              control={control}
              name="categoryIds"
              render={({ field }) => (
                <div style={CHIPS_STYLE}>
                  {sortCategoriesByCreation(categories).map((category) => (
                    <ToggleChip
                      key={category.id}
                      label={category.name}
                      icon={resolveCategoryIcon(category.icon)}
                      selected={field.value.includes(category.id)}
                      onToggle={() => field.onChange(toggleId(field.value, category.id))}
                    />
                  ))}
                </div>
              )}
            />
            <FieldError message={formState.errors.categoryIds?.message} />
          </div>
        </div>
      </IonContent>
    </>
  );
}
