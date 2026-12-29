import { IonButton, IonIcon } from '@ionic/react';
import { imageOutline } from 'ionicons/icons';
import { useNavigate } from 'react-router-dom';
import { formatDistance } from '../../shared/geo/distance';
import { formatVndRange } from '../../shared/money/vnd';
import { StarRatingView } from '../../shared/components/StarRatingView';
import { StatusChip } from '../../shared/components/StatusChip';
import { PersonalBadges } from '../personal-view/PersonalBadges';
import type { PersonalMark } from '../personal-view/personalMarks';
import { AuthedImage } from '../photos/AuthedImage';
import { ReviewStatusBadge } from './ReviewStatusBadge';
import type { PlaceWithRelations } from './types';

/** Số Mục đích tối đa hiển thị trực tiếp trên thẻ trước khi gộp thành "+N" (mục 6.6 PLAN.md). */
const MAX_VISIBLE_PURPOSES = 3;

const NO_MARKS: readonly PersonalMark[] = [];

export interface PlaceCardProps {
  place: PlaceWithRelations;
  /** Tên các Mục đích theo id (`purposeNames`); lựa chọn thuộc tầng khác không hiện trên thẻ (P15). */
  purposeNameById: ReadonlyMap<string, string>;
  /** Khoảng cách tới tâm khu vực đang xem (mét); không truyền khi khu vực hoặc quán chưa có vị trí. */
  distanceMeters?: number;
  /** Vì sao quán nằm trong "Cá nhân"; chỉ truyền khi đang xem "Cá nhân" (P14 PLAN-Y7.md). */
  marks?: readonly PersonalMark[];
  /** Gỡ quán khỏi "Cá nhân"; không truyền thì không có nút "Gỡ" (P15 PLAN-Y7.md). */
  onRemove?: () => void;
}

/** Nối tối đa {@link MAX_VISIBLE_PURPOSES} tên Mục đích, phần dư gộp thành `"+N"`. */
function formatPurposes(
  tagIds: readonly string[],
  purposeNameById: ReadonlyMap<string, string>,
): string {
  const names = tagIds
    .map((id) => purposeNameById.get(id))
    .filter((name): name is string => Boolean(name));
  if (names.length === 0) {
    return '';
  }
  const visible = names.slice(0, MAX_VISIBLE_PURPOSES);
  const extraCount = names.length - visible.length;
  return extraCount > 0 ? `${visible.join(', ')} +${extraCount}` : visible.join(', ');
}

/**
 * Thẻ địa điểm trong danh sách (mục 6.6 PLAN.md): ảnh đầu tiên 88×88 bên
 * trái, tên/Mục đích+giá/sao+trạng thái+nhãn duyệt+nhãn Cá nhân+khoảng cách bên phải. Chạm vào thẻ mở
 * trang chi tiết. Nút "Gỡ" nằm cạnh phần bấm mở quán, không nằm trong, để bàn phím và trình đọc màn hình
 * dùng được cả hai.
 */
export function PlaceCard({
  place,
  purposeNameById,
  distanceMeters,
  marks = NO_MARKS,
  onRemove,
}: PlaceCardProps): React.JSX.Element {
  const navigate = useNavigate();
  const firstPhoto = place.photos[0];

  function open(): void {
    navigate(`/places/${place.id}`);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
  }

  const purposeText = formatPurposes(place.tagIds, purposeNameById);
  const priceText = formatVndRange(place.priceMinVnd, place.priceMaxVnd);
  const row2Text = [purposeText, priceText].filter(Boolean).join(' · ');

  return (
    <div className="wtg-card">
      <div
        className="wtg-card__main"
        role="button"
        tabIndex={0}
        aria-label={place.name}
        onClick={open}
        onKeyDown={handleKeyDown}
      >
        {firstPhoto ? (
          <AuthedImage
            storagePath={firstPhoto.storagePath}
            size={400}
            alt=""
            className="wtg-list-thumb"
          />
        ) : (
          <div
            className="wtg-list-thumb"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--ion-color-light)',
            }}
          >
            <IonIcon icon={imageOutline} color="medium" aria-hidden="true" />
          </div>
        )}

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <p
            style={{
              margin: 0,
              fontWeight: 600,
              fontSize: 17,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {place.name}
          </p>
          {row2Text && (
            <p className="wtg-caption" style={{ margin: 0, color: 'var(--ion-color-medium)' }}>
              {row2Text}
            </p>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <StarRatingView value={place.rating} size="small" />
            <StatusChip status={place.status} />
            <ReviewStatusBadge status={place.reviewStatus} />
            <PersonalBadges marks={marks} />
            {distanceMeters !== undefined && (
              <span className="wtg-caption" style={{ color: 'var(--ion-color-medium)' }}>
                {formatDistance(distanceMeters)}
              </span>
            )}
          </div>
        </div>
      </div>
      {onRemove && (
        <IonButton
          className="wtg-tap-target wtg-card__remove"
          fill="clear"
          aria-label={`Gỡ ${place.name} khỏi Cá nhân`}
          onClick={onRemove}
        >
          Gỡ
        </IonButton>
      )}
    </div>
  );
}
