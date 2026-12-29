import type { ConnectionStatus } from './checkConnection';

/** Câu báo cho hai tình trạng không bình thường: điện thoại mất mạng, và máy chủ nghỉ. */
type ProblemText = Readonly<Record<Exclude<ConnectionStatus, 'online'>, string>>;

/** Dòng báo ở đầu trang (P32 PLAN-Y11.md). */
export const BANNER_TEXT: ProblemText = {
  offline: 'Đang offline — chỉ xem được',
  server_down: 'Máy chủ đang nghỉ. Chỉ xem được quán đã lưu trên máy này.',
};

/** Bấm Lưu trong form mà chưa lưu được (P38). */
export const SAVE_BLOCKED_TEXT: ProblemText = {
  offline: 'Máy bạn đang mất mạng, chưa lưu được. Cứ để trang này mở, khi có mạng lại thì bấm Lưu.',
  server_down:
    'Máy chủ đang nghỉ, chưa lưu được. Cứ để trang này mở, khi máy chủ chạy lại thì bấm Lưu.',
};

/** Bấm "Tiếp tục với Google" (P40). */
export const SIGN_IN_BLOCKED_TEXT: ProblemText = {
  offline: 'Máy bạn đang mất mạng, hãy thử lại sau.',
  server_down: 'Máy chủ đang nghỉ, hãy thử lại sau.',
};

/** Dán link Google Maps rút gọn lúc máy chủ nghỉ (P39). */
export const MAPS_LINK_SERVER_DOWN_TEXT = 'Máy chủ đang nghỉ, chưa đọc được link này.';

/** Máy chủ nghỉ mà máy này chưa lưu quán nào để xem (P33). */
export const NO_SAVED_PLACES_TITLE = 'Máy chủ đang nghỉ';
export const NO_SAVED_PLACES_TEXT =
  'Máy này chưa lưu danh sách quán nào. App tự thử lại khi máy chủ chạy.';

/** Mở một quán chưa lưu trên máy này lúc mất mạng hoặc máy chủ nghỉ (P51). */
export const UNSAVED_PLACE_TITLE = 'Quán này chưa lưu trên máy này';
export const UNSAVED_PLACE_TEXT: ProblemText = {
  offline: 'Có mạng lại thì app tự tải.',
  server_down: 'Máy chủ chạy lại thì app tự tải.',
};
