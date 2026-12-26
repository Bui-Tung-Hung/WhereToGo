import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonAlert,
} from '@ionic/react';
import { addOutline } from 'ionicons/icons';
import { useMemo, useState } from 'react';
import { toUserMessage } from '../../lib/errors';
import { useOnlineStatus } from '../../shared/hooks/useOnlineStatus';
import { useCategories } from '../categories/categoryQueries';
import { resolvePlaceCategories } from '../categories/categoryRules';
import { usePlaces } from '../places/placeQueries';
import { findPlacesOnlyWithPurpose, groupByFacet, lastPurposeMessage } from './facets';
import { TagEditorSheet } from './TagEditorSheet';
import { useDeleteTag, useTags } from './tagQueries';
import type { Tag } from './tagRepository';

/** Sheet đang mở: thêm mới (`tag` null) hoặc sửa một lựa chọn. */
interface EditorState {
  tag: Tag | null;
}

/**
 * Quản lý bộ lọc `#/settings/tags` (mục 3.1 PLAN-Y8.md): các lựa chọn xếp theo tầng, kèm số địa điểm
 * và các nhóm được hiện; bấm để sửa, nút "Thêm" để tạo, vuốt trái để xoá (chặn khi còn địa điểm chỉ
 * có đúng mục đích đó — P6). Thao tác ghi bị ẩn/khoá khi offline (D13), và khi chưa có danh sách địa
 * điểm để kiểm P6.
 */
export function ManageTagsPage(): React.JSX.Element {
  const { data: tags = [] } = useTags();
  const { data: categories = [] } = useCategories();
  const placesQuery = usePlaces();
  const places = useMemo(() => placesQuery.data ?? [], [placesQuery.data]);
  const deleteTag = useDeleteTag();
  const isOnline = useOnlineStatus();
  const canWrite = isOnline && placesQuery.data !== undefined;
  const [presentAlert] = useIonAlert();
  const [editor, setEditor] = useState<EditorState | null>(null);

  const placeCountByTagId = useMemo(() => {
    const counts = new Map<string, number>();
    for (const place of places) {
      for (const tagId of place.tagIds) {
        counts.set(tagId, (counts.get(tagId) ?? 0) + 1);
      }
    }
    return counts;
  }, [places]);

  function showError(error: unknown): void {
    void presentAlert({ header: 'Lỗi', message: toUserMessage(error), buttons: ['Đóng'] });
  }

  function handleDelete(tag: Tag): void {
    const onlyHere = findPlacesOnlyWithPurpose(places, tag, tags);
    if (onlyHere.length > 0) {
      void presentAlert({
        header: 'Không xoá được lựa chọn',
        message: lastPurposeMessage(onlyHere.length),
        buttons: ['Đóng'],
      });
      return;
    }
    void presentAlert({
      header: 'Xoá lựa chọn',
      message: `"${tag.name}" sẽ bị gỡ khỏi ${placeCountByTagId.get(tag.id) ?? 0} địa điểm.`,
      buttons: [
        { text: 'Huỷ', role: 'cancel' },
        {
          text: 'Xoá',
          role: 'destructive',
          handler: () => deleteTag.mutate(tag.id, { onError: showError }),
        },
      ],
    });
  }

  function describeCategories(tag: Tag): string {
    const names = resolvePlaceCategories(tag, categories).map((category) => category.name);
    return names.length > 0 ? names.join(', ') : 'Chưa hiện ở nhóm nào';
  }

  function renderTag(tag: Tag): React.JSX.Element {
    return (
      <IonItemSliding key={tag.id}>
        <IonItem
          button={canWrite}
          className="wtg-tap-target"
          onClick={canWrite ? () => setEditor({ tag }) : undefined}
        >
          <IonLabel>
            <h2>{tag.name}</h2>
            <p className="wtg-caption wtg-row-detail">
              {placeCountByTagId.get(tag.id) ?? 0} địa điểm · {describeCategories(tag)}
            </p>
          </IonLabel>
        </IonItem>
        {canWrite && (
          <IonItemOptions side="end">
            <IonItemOption color="danger" onClick={() => handleDelete(tag)}>
              Xoá
            </IonItemOption>
          </IonItemOptions>
        )}
      </IonItemSliding>
    );
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/settings" text="Cài đặt" />
          </IonButtons>
          <IonTitle>Quản lý bộ lọc</IonTitle>
          {canWrite && (
            <IonButtons slot="end">
              <IonButton
                className="wtg-tap-target"
                aria-label="Thêm lựa chọn"
                onClick={() => setEditor({ tag: null })}
              >
                <IonIcon icon={addOutline} slot="icon-only" aria-hidden="true" />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      <IonContent className="wtg-page">
        {tags.length === 0 && <p className="wtg-caption">Chưa có lựa chọn nào.</p>}
        {groupByFacet(tags).map((group) => (
          <div key={group.facet.id} className="wtg-group">
            <p className="wtg-group-title">{group.facet.label}</p>
            <IonList>{group.tags.map(renderTag)}</IonList>
          </div>
        ))}
      </IonContent>
      <TagEditorSheet
        isOpen={editor !== null}
        tag={editor?.tag ?? null}
        tags={tags}
        places={places}
        onDidDismiss={() => setEditor(null)}
      />
    </IonPage>
  );
}
