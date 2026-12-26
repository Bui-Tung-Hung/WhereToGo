import type { RefresherCustomEvent } from '@ionic/react';
import { usePlaceScope } from '../place-scope/usePlaceScope';
import { useTags } from '../tags/tagQueries';
import { usePlaces } from './placeQueries';

/** Việc làm khi kéo xuống để làm mới trang có danh sách quán: lấy lại vị trí, quán và nhãn. */
export function useRefreshPlaces(): (event: RefresherCustomEvent) => Promise<void> {
  const placesQuery = usePlaces();
  const tagsQuery = useTags();
  const { refreshPosition } = usePlaceScope();

  return async (event) => {
    refreshPosition();
    await Promise.all([placesQuery.refetch(), tagsQuery.refetch()]);
    event.detail.complete();
  };
}
