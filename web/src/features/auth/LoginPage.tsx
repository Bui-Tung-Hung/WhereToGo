import { IonButton, IonContent, IonPage } from '@ionic/react';
import { useState } from 'react';
import { toUserMessage } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { PRIVACY_POLICY_URL } from '../../lib/privacyPolicy';
import { SIGN_IN_BLOCKED_TEXT } from '../connection/connectionText';
import { useConnection } from '../connection/useConnection';
import { getAuthRedirectErrorMessage } from './authRedirectError';
import { signInWithGoogle } from './authService';

/**
 * Trang đăng nhập — điểm vào duy nhất khi chưa có session (mục 6.6 PLAN.md). Kiểm máy chủ trước khi sang
 * Google: máy chủ nghỉ hoặc mất mạng thì báo ngay ở đây, không để rơi vào trang lỗi của trình duyệt (P40
 * PLAN-Y11.md).
 */
export function LoginPage(): React.JSX.Element {
  const [errorMessage, setErrorMessage] = useState<string | null>(getAuthRedirectErrorMessage);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const { recheck } = useConnection();

  async function handleSignIn(): Promise<void> {
    setErrorMessage(null);
    setIsSigningIn(true);
    const status = await recheck();
    if (status !== 'online') {
      setErrorMessage(SIGN_IN_BLOCKED_TEXT[status]);
      setIsSigningIn(false);
      return;
    }
    try {
      await signInWithGoogle();
      // Thành công thì trình duyệt điều hướng sang Google ngay, không cần
      // tắt isSigningIn ở đây.
    } catch (error) {
      logger.error('sign_in_failed', {});
      setErrorMessage(toUserMessage(error));
      setIsSigningIn(false);
    }
  }

  return (
    <IonPage>
      <IonContent className="ion-padding">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100%',
            gap: 16,
            textAlign: 'center',
          }}
        >
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={96} height={96} />
          <h1 className="wtg-display">WhereToGo</h1>
          <p className="wtg-caption">Kho địa điểm chung để chọn chỗ ăn, chỗ chơi</p>

          <IonButton
            expand="block"
            color="primary"
            style={{ width: '100%' }}
            disabled={isSigningIn}
            onClick={() => void handleSignIn()}
          >
            Tiếp tục với Google
          </IonButton>

          <p className="wtg-caption">
            Khi tiếp tục, bạn đồng ý với <a href={PRIVACY_POLICY_URL}>Chính sách quyền riêng tư</a>.
          </p>

          {errorMessage && (
            <p className="wtg-caption" role="alert" style={{ color: 'var(--ion-color-danger)' }}>
              {errorMessage}
            </p>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
}
