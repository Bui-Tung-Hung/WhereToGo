import { useIonToast } from '@ionic/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';
import { toUserMessage } from '../../lib/errors';
import { applyPlacePatch, getCachedPlace, withPersonalLinks } from '../places/placeCache';
import { savePersonalLinks } from '../places/placeService';
import { QUERY_KEYS } from '../places/queryKeys';
import type { PersonalLinks, Place } from '../places/types';

/** Thời gian hiện thông báo có nút "Hoàn tác" (P16 PLAN-Y7.md). */
const UNDO_TOAST_MS = 5000;
const INFO_TOAST_MS = 1500;
const ERROR_TOAST_MS = 2500;

const NO_LINKS: PersonalLinks = { favoritedAt: null, likeCount: 0 };

/** Phần của một quán cần cho việc gỡ. */
export type RemovablePlace = Pick<Place, 'id' | 'name' | 'favoritedAt' | 'likeCount'>;

interface LinksChange {
  kind: 'remove' | 'restore';
  placeId: string;
  placeName: string;
  before: PersonalLinks;
  after: PersonalLinks;
}

/** Tuỳ chọn của một thông báo ở cạnh dưới màn hình. */
type ToastOptions = Exclude<Parameters<ReturnType<typeof useIonToast>[0]>[0], string>;

/** Câu báo sau khi gỡ xong; quán có sao thì nói rõ là đã bỏ cả sao. */
function removedMessage({ placeName, before }: LinksChange): string {
  return before.favoritedAt === null
    ? `Đã gỡ khỏi Cá nhân: ${placeName}.`
    : `Đã gỡ khỏi Cá nhân và bỏ Yêu thích: ${placeName}.`;
}

/**
 * Gỡ một quán khỏi "Cá nhân" (P15–P18 PLAN-Y7.md): bỏ ngôi sao và đưa số lượt thả tim về 0. Danh sách đổi
 * ngay, lưu xong thì hiện thông báo có nút "Hoàn tác", lỗi thì trả lại như cũ.
 *
 * Chỉ `PersonalViewProvider` gọi hook này, một lần cho cả app: `useIonToast` giữ thông báo riêng cho từng
 * chỗ gọi, nên nhiều chỗ gọi thì hai thông báo có thể chồng lên nhau.
 */
export function useRemoveFromPersonal(): (place: RemovablePlace) => void {
  const queryClient = useQueryClient();
  const [presentToast, dismissToast] = useIonToast();
  const lastToast = useRef<Promise<void>>(Promise.resolve());

  /** Thay thông báo đang mở. Xếp hàng, vì gọi hiện khi cái trước chưa đóng hẳn thì Ionic bỏ qua cái sau. */
  function replaceToast(options: ToastOptions): void {
    async function replace(): Promise<void> {
      await dismissToast();
      await presentToast({ position: 'bottom', ...options });
    }
    lastToast.current = lastToast.current.then(replace, replace);
  }

  const { mutate } = useMutation<void, unknown, LinksChange>({
    networkMode: 'always',
    mutationFn: ({ placeId, after }) => savePersonalLinks(placeId, after),
    onMutate: async ({ placeId, after }) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEYS.places });
      applyPlacePatch(queryClient, placeId, (place) => withPersonalLinks(place, after));
    },
    onSuccess: (_data, change) => {
      const { kind, placeId, after } = change;
      // Lượt tải chen vào giữa chừng có thể vừa mang giá trị cũ về; lượt bị huỷ lúc bắt đầu thì tải lại.
      applyPlacePatch(queryClient, placeId, (place) => withPersonalLinks(place, after));
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.places });
      if (kind === 'restore') {
        replaceToast({ message: 'Đã hoàn tác', duration: INFO_TOAST_MS });
        return;
      }
      replaceToast({
        message: removedMessage(change),
        duration: UNDO_TOAST_MS,
        buttons: [{ text: 'Hoàn tác', handler: () => undo(change) }],
      });
    },
    onError: (error, { placeId, before }) => {
      applyPlacePatch(queryClient, placeId, (place) => withPersonalLinks(place, before));
      replaceToast({ message: toUserMessage(error), duration: ERROR_TOAST_MS, color: 'danger' });
    },
  });

  /** Trả lại sao và số lượt thả tim cũ, trừ khi người dùng đã tự đưa quán vào lại (P17). */
  function undo({ placeId, placeName, before, after }: LinksChange): void {
    const current = getCachedPlace(queryClient, placeId);
    if (current && (current.favoritedAt !== null || current.likeCount > 0)) {
      replaceToast({
        message: 'Quán này đã có lại trong Cá nhân.',
        duration: ERROR_TOAST_MS,
      });
      return;
    }
    mutate({ kind: 'restore', placeId, placeName, before: after, after: before });
  }

  return useCallback(
    ({ id, name, favoritedAt, likeCount }) =>
      mutate({
        kind: 'remove',
        placeId: id,
        placeName: name,
        before: { favoritedAt, likeCount },
        after: NO_LINKS,
      }),
    [mutate],
  );
}
