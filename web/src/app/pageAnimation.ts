import { createAnimation, iosTransitionAnimation, type AnimationBuilder } from '@ionic/react';

/**
 * Tạo hiệu ứng đổi trang của app: trượt như Ionic, trừ khi máy vừa tự trượt trang rồi thì đổi trang ngay.
 *
 * Vuốt từ mép trái trên iPhone thì hệ điều hành tự trượt về trang trước, xong mới báo cho app. App mà
 * trượt tiếp thì người dùng thấy trang trước trượt ra hai lần (P2 PLAN-VUOT-VE.md). Máy không báo là đã
 * trượt thì app vẫn trượt như thường (P4).
 *
 * Chỉ gọi một lần, lúc khởi động: hàm nghe `popstate` suốt thời gian app chạy.
 *
 * @returns Hiệu ứng để đưa vào `navAnimation` của `setupIonicReact`.
 */
export function createPageAnimation(): AnimationBuilder {
  // Mở trang mới không phát `popstate`, nên phải nhớ cả địa chỉ, và chỉ dùng cho một lần đổi trang.
  let swipedToUrl: string | null = null;

  window.addEventListener(
    'popstate',
    (event) => {
      swipedToUrl = event.hasUAVisualTransition ? window.location.href : null;
    },
    { capture: true },
  );

  return (baseEl, opts) => {
    const isAlreadySwiped = swipedToUrl === window.location.href;
    swipedToUrl = null;
    return isAlreadySwiped ? createAnimation() : iosTransitionAnimation(baseEl, opts);
  };
}
