import { useCallback, useEffect, useState } from 'react';
import type { PhotoRef } from './types';

/** Trạng thái ảnh của form địa điểm và các hàm đổi nó. */
export interface PlaceFormPhotosState {
  /** Ảnh đã có của quán còn giữ lại, theo thứ tự hiện. */
  existingPhotos: PhotoRef[];
  /** Ảnh đã có bị gỡ trong form. */
  removedPhotos: PhotoRef[];
  /** File ảnh mới, theo thứ tự chọn. */
  newPhotoFiles: File[];
  /** Object URL xem trước của `newPhotoFiles`, cùng thứ tự. */
  previewUrls: string[];
  /** Nạp ảnh đã có khi mở form sửa / đề xuất. */
  setInitialPhotos: (photos: PhotoRef[]) => void;
  pickPhotos: (files: File[]) => void;
  removeNewPhoto: (index: number) => void;
  removeExistingPhoto: (photo: PhotoRef) => void;
  /** Bỏ hết ảnh, như lúc mới mở form thêm quán. */
  clearPhotos: () => void;
  /** Có ảnh mới hoặc ảnh bị gỡ. */
  hasPhotoChanges: boolean;
}

/**
 * Trạng thái ảnh của form địa điểm (P16 PLAN-SELFHOST-2C.md, tách từ `PlaceFormPage`): ảnh đã có,
 * ảnh bị gỡ, file mới và object URL xem trước (tạo khi danh sách file đổi, giải phóng khi đổi
 * tiếp hoặc unmount).
 */
export function usePlaceFormPhotos(): PlaceFormPhotosState {
  const [existingPhotos, setExistingPhotos] = useState<PhotoRef[]>([]);
  const [removedPhotos, setRemovedPhotos] = useState<PhotoRef[]>([]);
  const [newPhotoFiles, setNewPhotoFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  // Xem trước ảnh mới chọn qua object URL, giải phóng khi danh sách đổi/unmount.
  useEffect(() => {
    const urls = newPhotoFiles.map((file) => URL.createObjectURL(file));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- URL tạo và giải phóng thành cặp trong cùng effect (giữ nguyên code cũ của PlaceFormPage).
    setPreviewUrls(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newPhotoFiles]);

  const pickPhotos = useCallback((files: File[]) => {
    setNewPhotoFiles((previous) => [...previous, ...files]);
  }, []);

  const removeNewPhoto = useCallback((index: number) => {
    setNewPhotoFiles((previous) => previous.filter((_, i) => i !== index));
  }, []);

  const removeExistingPhoto = useCallback((photo: PhotoRef) => {
    setExistingPhotos((previous) => previous.filter((p) => p.id !== photo.id));
    setRemovedPhotos((previous) => [...previous, photo]);
  }, []);

  const clearPhotos = useCallback(() => {
    setExistingPhotos([]);
    setRemovedPhotos([]);
    setNewPhotoFiles([]);
  }, []);

  return {
    existingPhotos,
    removedPhotos,
    newPhotoFiles,
    previewUrls,
    setInitialPhotos: setExistingPhotos,
    pickPhotos,
    removeNewPhoto,
    removeExistingPhoto,
    clearPhotos,
    hasPhotoChanges: newPhotoFiles.length > 0 || removedPhotos.length > 0,
  };
}
