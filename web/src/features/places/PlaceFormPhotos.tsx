import { IonIcon } from '@ionic/react';
import { closeOutline } from 'ionicons/icons';
import { PhotoGallery } from '../photos/PhotoGallery';
import { PhotoPicker } from '../photos/PhotoPicker';
import type { PhotoRef } from './types';

export interface PlaceFormPhotosProps {
  existingPhotos: readonly PhotoRef[];
  newPhotoFiles: readonly File[];
  /** Object URL xem trước của `newPhotoFiles`, cùng thứ tự. */
  previewUrls: readonly string[];
  onPick: (files: File[]) => void;
  onRemoveNew: (index: number) => void;
  onRemoveExisting: (photo: PhotoRef) => void;
}

/**
 * Nhóm "Ảnh" của form địa điểm (P16 PLAN-SELFHOST-2C.md, tách nguyên từ `PlaceFormPage`): ảnh đã
 * có (gỡ được), ảnh mới chờ tải lên (bỏ được) và nút chọn ảnh.
 */
export function PlaceFormPhotos(props: PlaceFormPhotosProps): React.JSX.Element {
  const { existingPhotos, newPhotoFiles, previewUrls, onPick, onRemoveNew, onRemoveExisting } =
    props;
  return (
    <div className="wtg-group">
      <p className="wtg-group-title">Ảnh</p>
      {existingPhotos.length > 0 && (
        <PhotoGallery photos={existingPhotos} editable onRemove={onRemoveExisting} />
      )}
      {newPhotoFiles.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            overflowX: 'auto',
            marginTop: existingPhotos.length > 0 ? 8 : 0,
          }}
        >
          {newPhotoFiles.map((file, index) => (
            <div key={`${file.name}-${index}`} style={{ position: 'relative', flexShrink: 0 }}>
              {previewUrls[index] && (
                <img src={previewUrls[index]} alt="Ảnh chờ tải lên" className="wtg-list-thumb" />
              )}
              <button
                type="button"
                className="wtg-tap-target"
                aria-label="Bỏ ảnh này"
                onClick={() => onRemoveNew(index)}
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  background: 'rgba(0, 0, 0, 0.6)',
                  borderRadius: '50%',
                }}
              >
                <IonIcon icon={closeOutline} color="light" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div style={{ marginTop: 8 }}>
        <PhotoPicker onPick={onPick} />
      </div>
    </div>
  );
}
