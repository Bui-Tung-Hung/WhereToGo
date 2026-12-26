import { IonAccordion, IonAccordionGroup, IonButton, IonItem, IonLabel } from '@ionic/react';
import { toggleId } from '../../shared/lists/idLists';
import { groupByFacet, type FacetGroup } from '../tags/facets';
import { TagChips } from '../tags/TagChips';
import type { Tag } from '../tags/tagRepository';
import { FieldError } from './FieldError';

export interface PlaceFormFacetsProps {
  /** Các lựa chọn hiện trong form (`formTags`); `undefined` khi chưa tải được danh sách. */
  tags: readonly Tag[] | undefined;
  /** Tải danh sách bị lỗi (`false` khi đang tải). */
  hasLoadError: boolean;
  onRetry: () => void;
  /** Đã chọn ít nhất một nhóm. */
  hasCategory: boolean;
  /** Id các lựa chọn của địa điểm. */
  value: string[];
  onChange: (tagIds: string[]) => void;
  isPurposeRequired: boolean;
  errorMessage?: string;
}

/**
 * Hai mục "Mục đích" và "Đặc điểm" của form địa điểm (P8–P13 PLAN-Y8.md). Mục đích luôn mở; 5 tầng
 * còn lại gập, mở được nhiều tầng, đầu mỗi tầng ghi các lựa chọn đang có.
 */
export function PlaceFormFacets({
  tags,
  hasLoadError,
  onRetry,
  hasCategory,
  value,
  onChange,
  isPurposeRequired,
  errorMessage,
}: PlaceFormFacetsProps): React.JSX.Element {
  const groups = hasCategory && tags ? groupByFacet(tags) : [];
  const purposeGroup = groups.find((group) => group.facet.id === 'purpose');
  const traitGroups = groups.filter((group) => group !== purposeGroup);
  /** Nhóm đã chọn không có Mục đích nào, nên cũng không bắt chọn (P8). */
  const hasNoPurposeToChoose = hasCategory && tags !== undefined && purposeGroup === undefined;

  function renderChips(group: FacetGroup): React.JSX.Element {
    return (
      <TagChips
        tags={group.tags}
        selected={value}
        onToggle={(tagId) => onChange(toggleId(value, tagId))}
      />
    );
  }

  function renderPurposeBody(): React.JSX.Element {
    if (!hasCategory) {
      return <p className="wtg-caption">Chọn nhóm trước.</p>;
    }
    if (purposeGroup) {
      return renderChips(purposeGroup);
    }
    if (hasNoPurposeToChoose) {
      return <p className="wtg-caption">Nhóm này chưa có mục đích nào để chọn.</p>;
    }
    if (!hasLoadError) {
      return <p className="wtg-caption">Đang tải…</p>;
    }
    return (
      <>
        <p className="wtg-caption">Không tải được danh sách lựa chọn.</p>
        <IonButton className="wtg-tap-target" fill="outline" type="button" onClick={onRetry}>
          Thử lại
        </IonButton>
      </>
    );
  }

  return (
    <>
      <div className="wtg-group">
        <p className="wtg-group-title">
          {isPurposeRequired && !hasNoPurposeToChoose ? 'Mục đích *' : 'Mục đích'}
        </p>
        {renderPurposeBody()}
        <FieldError message={errorMessage} />
      </div>

      {traitGroups.length > 0 && (
        <div className="wtg-group">
          <p className="wtg-group-title">Đặc điểm</p>
          <IonAccordionGroup multiple>
            {traitGroups.map((group) => (
              <IonAccordion key={group.facet.id} value={group.facet.id}>
                <IonItem slot="header" className="wtg-tap-target">
                  <IonLabel>
                    <h2>{group.facet.label}</h2>
                    <p className="wtg-caption wtg-row-detail">
                      {selectedNames(group, value) || 'Chưa chọn'}
                    </p>
                  </IonLabel>
                </IonItem>
                <div slot="content" style={{ padding: '8px 16px 16px' }}>
                  {renderChips(group)}
                  {group.facet.hint && (
                    <p className="wtg-caption" style={{ marginTop: 8 }}>
                      {group.facet.hint}
                    </p>
                  )}
                </div>
              </IonAccordion>
            ))}
          </IonAccordionGroup>
        </div>
      )}
    </>
  );
}

/** Tên các lựa chọn đang có trong một tầng, cách nhau bằng dấu phẩy. */
function selectedNames(group: FacetGroup, tagIds: readonly string[]): string {
  return group.tags
    .filter((tag) => tagIds.includes(tag.id))
    .map((tag) => tag.name)
    .join(', ');
}
