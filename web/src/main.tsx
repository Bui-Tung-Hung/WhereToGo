import { setupIonicReact } from '@ionic/react';

// CSS lõi Ionic (thứ tự theo docs chính thức) rồi tới theme của app.
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import '@ionic/react/css/palettes/dark.system.css';

import './theme/fonts.css';
import './theme/variables.css';
import './theme/global.css';
import './theme/themes.css';

import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { createPageAnimation } from './app/pageAnimation';
import { hasAuthCodeInUrl } from './features/auth/authBootstrap';
import { captureAuthRedirectError } from './features/auth/authRedirectError';
import { initializeAuth } from './features/auth/authService';

setupIonicReact({
  mode: 'ios',
  animated: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  // Để máy tự lo việc vuốt về: cả máy và Ionic cùng nhận một cú vuốt thì trang mở sau bị ẩn
  // (docs/PLAN-VUOT-VE.md).
  swipeBackEnabled: false,
  navAnimation: createPageAnimation(),
});

/**
 * Khởi động app: bắt lỗi đăng nhập Supabase trả về qua URL (vd. đăng ký bị
 * tắt) và đưa URL về `#/login`. Chỉ khi URL có `?code=` (vừa đăng nhập Google,
 * OAuth PKCE) mới chờ supabase-js đổi code lấy session TRƯỚC khi router render
 * (mục 6.1 PLAN.md); còn lại render `<App />` ngay, để không có màn hình đen
 * khi mạng chậm hoặc máy chủ tắt (P15 PLAN-SELFHOST-1.md).
 */
async function bootstrap(): Promise<void> {
  captureAuthRedirectError();
  if (hasAuthCodeInUrl(window.location.search)) {
    await initializeAuth();
  }

  const container = document.getElementById('root');
  if (!container) {
    throw new Error('Không tìm thấy phần tử #root');
  }

  createRoot(container).render(<App />);
}

void bootstrap();
