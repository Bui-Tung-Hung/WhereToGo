import { AuthedImage } from '../photos/AuthedImage';
import type { PlacePayloadPhoto } from '../places/placePayload';
import type { PlaceDiff } from './placeDiff';

export interface PlaceDiffViewProps {
  diff: PlaceDiff;
  /** Tên bên trước, ví dụ "Hiện tại". */
  beforeLabel: string;
  /** Tên bên sau, ví dụ "Đề xuất", "Bản 3". */
  afterLabel: string;
}

function PhotoRow({ photos }: { photos: readonly PlacePayloadPhoto[] }): React.JSX.Element {
  return (
    <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 4 }}>
      {photos.map((photo) => (
        <AuthedImage
          key={photo.id}
          storagePath={photo.storage_path}
          size={400}
          alt="Ảnh của quán"
          className="wtg-list-thumb"
        />
      ))}
    </div>
  );
}

/**
 * Hiện kết quả so sánh hai dữ liệu quán (P5 PLAN-SELFHOST-2C.md): mỗi mục khác nhau một nhóm có
 * dòng `<beforeLabel>:` và `<afterLabel>:`, rồi nhóm "Ảnh" (ảnh thêm, ảnh bỏ, đổi thứ tự).
 * Không khác gì thì hiện "Không có gì khác nhau."
 */
export function PlaceDiffView({
  diff,
  beforeLabel,
  afterLabel,
}: PlaceDiffViewProps): React.JSX.Element {
  if (!diff.hasChanges) {
    return <p className="wtg-caption">Không có gì khác nhau.</p>;
  }

  const { added, removed, reordered } = diff.photos;
  const hasPhotoChanges = added.length > 0 || removed.length > 0 || reordered;

  return (
    <>
      {diff.fields.map((field) => (
        <div key={field.key} className="wtg-group">
          <p className="wtg-group-title">{field.label}</p>
          <p className="wtg-caption">{beforeLabel}:</p>
          <p style={{ whiteSpace: 'pre-wrap', marginTop: 0 }}>{field.before}</p>
          <p className="wtg-caption">{afterLabel}:</p>
          <p style={{ whiteSpace: 'pre-wrap', marginTop: 0 }}>{field.after}</p>
        </div>
      ))}

      {hasPhotoChanges && (
        <div className="wtg-group">
          <p className="wtg-group-title">Ảnh</p>
          {added.length > 0 && (
            <>
              <p className="wtg-caption">Thêm {added.length} ảnh</p>
              <PhotoRow photos={added} />
            </>
          )}
          {removed.length > 0 && (
            <>
              <p className="wtg-caption">Bỏ {removed.length} ảnh</p>
              <PhotoRow photos={removed} />
            </>
          )}
          {reordered && <p className="wtg-caption">Đổi thứ tự ảnh</p>}
        </div>
      )}
    </>
  );
}
