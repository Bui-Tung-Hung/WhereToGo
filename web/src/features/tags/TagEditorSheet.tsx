import { IonModal } from '@ionic/react';
import { useRef } from 'react';
import type { PlaceWithRelations } from '../places/types';
import type { Tag } from './tagRepository';
import { TagEditorForm } from './TagEditorForm';

export interface TagEditorSheetProps {
  isOpen: boolean;
  /** Lựa chọn đang sửa; `null` = thêm mới. */
  tag: Tag | null;
  /** Mọi lựa chọn hiện có, để kiểm trùng tên. */
  tags: readonly Tag[];
  /** Mọi địa điểm, để kiểm địa điểm nào mất Mục đích cuối cùng (P6). */
  places: readonly PlaceWithRelations[];
  /** Gọi khi sheet đã đóng hẳn (kể cả vuốt xuống để đóng). */
  onDidDismiss: () => void;
}

/**
 * Sheet thêm/sửa lựa chọn của bộ lọc. Nội dung chỉ được mount khi sheet mở, với `key` theo lựa
 * chọn, nên mỗi lần mở là một form mới (như `CategoryEditorSheet`).
 */
export function TagEditorSheet({
  isOpen,
  tag,
  tags,
  places,
  onDidDismiss,
}: TagEditorSheetProps): React.JSX.Element {
  const modalRef = useRef<HTMLIonModalElement>(null);

  return (
    <IonModal
      ref={modalRef}
      isOpen={isOpen}
      onDidDismiss={onDidDismiss}
      breakpoints={[0, 1]}
      initialBreakpoint={1}
    >
      {isOpen && (
        <TagEditorForm
          key={tag?.id ?? 'new'}
          tag={tag}
          tags={tags}
          places={places}
          onDone={() => void modalRef.current?.dismiss()}
        />
      )}
    </IonModal>
  );
}
