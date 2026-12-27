import { useMemo } from 'react';
import { useWatch, type Control } from 'react-hook-form';
import type { PlaceFormValues } from '../places/placeSchema';
import { SimilarPlacesHint } from './SimilarPlacesHint';

export interface NewPlaceDuplicateHintProps {
  control: Control<PlaceFormValues>;
  /**
   * Mã của quán đang thêm. Lần lưu trước báo lỗi mà thật ra đã tạo được quán thì quán đó mang mã này, và
   * không bị nhắc là trùng với chính nó.
   */
  placeId: string;
}

/**
 * Lời nhắc quán trùng ở form thêm (P24 PLAN-Y11.md), tự đổi theo tên, link và vị trí đang nhập. Tách riêng
 * để gõ tên không vẽ lại cả form.
 */
export function NewPlaceDuplicateHint({
  control,
  placeId,
}: NewPlaceDuplicateHintProps): React.JSX.Element {
  const [name, googleMapsUrl, latitude, longitude] = useWatch({
    control,
    name: ['name', 'googleMapsUrl', 'latitude', 'longitude'],
  });
  const candidate = useMemo(
    () => ({ id: placeId, name, googleMapsUrl, latitude, longitude }),
    [placeId, name, googleMapsUrl, latitude, longitude],
  );
  return <SimilarPlacesHint candidate={candidate} />;
}
