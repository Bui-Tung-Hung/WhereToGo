import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useRef } from 'react';
import { ToggleChip } from '../../shared/components/ToggleChip';
import { PRICE_SEGMENTS, segmentOptionLabel } from '../../shared/money/priceSegments';
import type { FacetGroup, FacetId } from '../tags/facets';
import { TagChips } from '../tags/TagChips';
import { useFacetFilter } from './useFacetFilter';

/** Nội dung của bảng: các lựa chọn của một tầng, hoặc các mức giá. */
export type FilterPanel = FacetId | 'price';

export interface FacetFilterSheetProps {
  /** `null` là bảng đang đóng. */
  panel: FilterPanel | null;
  /** Các tầng và lựa chọn hiện ở trang. */
  groups: readonly FacetGroup[];
  /** Gọi khi bảng đã đóng hẳn. */
  onClose: () => void;
}

/** Bảng trượt lên để chọn trong một tầng hoặc chọn mức giá; bấm là áp dụng ngay (P21 PLAN-Y8.md). */
export function FacetFilterSheet({
  panel,
  groups,
  onClose,
}: FacetFilterSheetProps): React.JSX.Element {
  const modalRef = useRef<HTMLIonModalElement>(null);
  const { selection, clearTags, choosePrice } = useFacetFilter();
  const group = groups.find(({ facet }) => facet.id === panel);
  const groupTagIds = group?.tags.map((tag) => tag.id) ?? [];
  const hasSelection =
    panel === 'price'
      ? selection.priceSegment !== null
      : groupTagIds.some((tagId) => selection.tagIds.includes(tagId));

  function clearPanel(): void {
    if (panel === 'price') {
      choosePrice(null);
    } else {
      clearTags(groupTagIds);
    }
  }

  return (
    <IonModal
      ref={modalRef}
      isOpen={panel !== null}
      onDidDismiss={onClose}
      breakpoints={[0, 0.6, 1]}
      initialBreakpoint={0.6}
      handle
    >
      <IonHeader>
        <IonToolbar>
          {hasSelection && (
            <IonButtons slot="start">
              <IonButton className="wtg-tap-target" onClick={clearPanel}>
                Bỏ chọn
              </IonButton>
            </IonButtons>
          )}
          <IonTitle>{panel === 'price' ? 'Giá' : group?.facet.label}</IonTitle>
          <IonButtons slot="end">
            <IonButton className="wtg-tap-target" onClick={() => void modalRef.current?.dismiss()}>
              Xong
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        {panel === 'price' && <PriceOptions />}
        {group && <FacetOptions group={group} />}
      </IonContent>
    </IonModal>
  );
}

/** Các lựa chọn của một tầng và chú thích của tầng (P13). */
function FacetOptions({ group: { facet, tags } }: { group: FacetGroup }): React.JSX.Element {
  const { selection, toggleTag } = useFacetFilter();
  const hints = [facet.hint, facet.filterHint].filter((hint) => hint !== null);
  return (
    <>
      <TagChips tags={tags} selected={selection.tagIds} onToggle={toggleTag} />
      {hints.map((hint) => (
        <p key={hint} className="wtg-caption">
          {hint}
        </p>
      ))}
    </>
  );
}

/** Các mức giá, chọn một; bấm lại mức đang chọn là bỏ. */
function PriceOptions(): React.JSX.Element {
  const { selection, choosePrice } = useFacetFilter();
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {PRICE_SEGMENTS.map((segment) => {
        const isSelected = segment.id === selection.priceSegment?.id;
        return (
          <ToggleChip
            key={segment.id}
            label={segmentOptionLabel(segment)}
            selected={isSelected}
            onToggle={() => choosePrice(isSelected ? null : segment)}
          />
        );
      })}
    </div>
  );
}
