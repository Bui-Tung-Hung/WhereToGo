import { IonApp, IonRouterOutlet } from '@ionic/react';
import { IonReactHashRouter } from '@ionic/react-router';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { ReactNode } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { env } from '../config/env';
import { AuditLogPage } from '../features/audit/AuditLogPage';
import { AuthProvider } from '../features/auth/AuthProvider';
import { LoginPage } from '../features/auth/LoginPage';
import { RequireAuth } from '../features/auth/RequireAuth';
import { CategoryPlacesPage } from '../features/categories/CategoryPlacesPage';
import { ManageCategoriesPage } from '../features/categories/ManageCategoriesPage';
import { checkConnection, type ConnectionStatus } from '../features/connection/checkConnection';
import { ConnectionProvider } from '../features/connection/ConnectionProvider';
import { FacetFilterProvider } from '../features/facet-filter/FacetFilterProvider';
import { HomePage } from '../features/home/HomePage';
import { NearbyPage } from '../features/nearby/NearbyPage';
import { PlaceScopeProvider } from '../features/place-scope/PlaceScopeProvider';
import { PlaceDetailPage } from '../features/places/PlaceDetailPage';
import { PlaceFormPage } from '../features/places/PlaceFormPage';
import { PlaceListPage } from '../features/places/PlaceListPage';
import { MyProposalsPage } from '../features/proposals/MyProposalsPage';
import { ProposalDetailPage } from '../features/proposals/ProposalDetailPage';
import { DeletedPlacesPage } from '../features/review/DeletedPlacesPage';
import { ReviewQueuePage } from '../features/review/ReviewQueuePage';
import { RequireRole } from '../features/roles/RequireRole';
import { SettingsPage } from '../features/settings/SettingsPage';
import { SwipePage } from '../features/swipe/SwipePage';
import { ManageTagsPage } from '../features/tags/ManageTagsPage';
import { UsersPage } from '../features/users/UsersPage';
import { PlaceHistoryPage } from '../features/versions/PlaceHistoryPage';
import { VersionDetailPage } from '../features/versions/VersionDetailPage';
import { pageFetch } from '../lib/fetchWithReadDeadline';
import { supabase } from '../lib/supabaseClient';
import {
  createPersister,
  createQueryClient,
  registerActiveQueryClient,
  shouldKeepQuery,
} from './queryClient';

/** Thời gian giữ cache đã persist hợp lệ trước khi bị bỏ qua (7 ngày, mục 6.7 PLAN.md). */
const PERSIST_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// Tạo một lần duy nhất cho cả vòng đời app (App chỉ được `createRoot().render()` một lần ở main.tsx).
const queryClient = createQueryClient();
registerActiveQueryClient(queryClient);
const persister = createPersister();

/** Kiểm kết nối với đúng máy chủ và trang web của app (P29 PLAN-Y11.md). */
function checkAppConnection(): Promise<ConnectionStatus> {
  return checkConnection({
    fetchImpl: pageFetch,
    supabaseUrl: env.supabaseUrl,
    publishableKey: env.supabasePublishableKey,
    siteFileUrl: `${import.meta.env.BASE_URL}favicon.ico?ping`,
    isDeviceOnline: () => navigator.onLine,
    loadSession: () => supabase.auth.getSession(),
  });
}

/** Bọc một trang cần đăng nhập. */
function authed(element: ReactNode): React.JSX.Element {
  return <RequireAuth>{element}</RequireAuth>;
}

/**
 * Gốc app (mục 6.4, 6.7 PLAN.md; mục 5 PLAN-UI-1.md).
 *
 * `PersistQueryClientProvider` bọc toàn bộ cây, với `buster` là phiên bản
 * app (`__APP_VERSION__`, khai báo ở `vite.config.ts`) — đổi phiên bản sẽ bỏ
 * qua cache cũ đã persist thay vì cố phục hồi dữ liệu có thể không còn khớp
 * hình dạng mới. Truy vấn nào còn dữ liệu thì được giữ trên máy, kể cả khi vừa tải lại bị lỗi
 * (`shouldKeepQuery`). Route: `#/login`, `#/home` (trang chủ), `#/swipe` (vuốt thẻ),
 * `#/search`, `#/favorites`, `#/categories/:id` (danh sách tạm — P9), `#/nearby` (bản đồ và danh
 * sách — P9 PLAN-Y4.md), `#/settings`, `#/settings/tags`, `#/settings/categories` (2 trang này chỉ admin vào
 * được, người khác bị chuyển về `#/settings` — P13 PLAN-SELFHOST-2A.md),
 * `#/settings/my-proposals`, `#/settings/review`, `#/settings/deleted` (2 trang này chỉ
 * manager/admin), `#/settings/users`, `#/settings/audit` (chỉ admin — P2 PLAN-SELFHOST-2C.md),
 * `#/places/new`, `#/places/:id`, `#/places/:id/edit`, `#/places/:id/propose`,
 * `#/places/:id/history`, `#/places/:id/versions/:versionId` (2 trang này chỉ manager/admin),
 * `#/proposals/:id`. Vai trò không đủ thì về `#/settings`. Link cũ `#/tabs/*` và
 * `/` chuyển về `#/home`; hash không khớp route nào chuyển về `/` (không bao
 * giờ ra màn hình trắng).
 *
 * `PlaceScopeProvider` và `FacetFilterProvider` nằm trong `AuthProvider` và bọc router: khu vực đang xem
 * và bộ lọc dùng chung cho mọi trang (P6 PLAN-Y2.md, P31 PLAN-Y8.md). `ConnectionProvider` bọc cả hai:
 * mọi trang, kể cả trang đăng nhập, dùng chung một tình trạng kết nối (P28 PLAN-Y11.md).
 */
export function App(): React.JSX.Element {
  return (
    <IonApp>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister,
          maxAge: PERSIST_MAX_AGE_MS,
          buster: __APP_VERSION__,
          dehydrateOptions: { shouldDehydrateQuery: shouldKeepQuery },
        }}
      >
        <AuthProvider>
          <ConnectionProvider check={checkAppConnection}>
            <PlaceScopeProvider>
              <FacetFilterProvider>
                <IonReactHashRouter>
                  <IonRouterOutlet>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/home" element={authed(<HomePage />)} />
                    <Route path="/swipe" element={authed(<SwipePage />)} />
                    <Route path="/search" element={authed(<PlaceListPage title="Tìm kiếm" />)} />
                    <Route
                      path="/favorites"
                      element={authed(
                        <PlaceListPage
                          title="Yêu thích"
                          favoritesOnly
                          emptyTitle="Chưa có địa điểm yêu thích"
                          emptyMessage="Bấm ngôi sao ở trang vuốt thẻ hoặc trang chi tiết."
                        />,
                      )}
                    />
                    <Route path="/nearby" element={authed(<NearbyPage />)} />
                    <Route path="/categories/:id" element={authed(<CategoryPlacesPage />)} />
                    <Route path="/settings" element={authed(<SettingsPage />)} />
                    <Route
                      path="/settings/tags"
                      element={authed(
                        <RequireRole minRole="admin">
                          <ManageTagsPage />
                        </RequireRole>,
                      )}
                    />
                    <Route
                      path="/settings/categories"
                      element={authed(
                        <RequireRole minRole="admin">
                          <ManageCategoriesPage />
                        </RequireRole>,
                      )}
                    />
                    <Route path="/settings/my-proposals" element={authed(<MyProposalsPage />)} />
                    <Route
                      path="/settings/review"
                      element={authed(
                        <RequireRole minRole="manager">
                          <ReviewQueuePage />
                        </RequireRole>,
                      )}
                    />
                    <Route
                      path="/settings/deleted"
                      element={authed(
                        <RequireRole minRole="manager">
                          <DeletedPlacesPage />
                        </RequireRole>,
                      )}
                    />
                    <Route
                      path="/settings/users"
                      element={authed(
                        <RequireRole minRole="admin">
                          <UsersPage />
                        </RequireRole>,
                      )}
                    />
                    <Route
                      path="/settings/audit"
                      element={authed(
                        <RequireRole minRole="admin">
                          <AuditLogPage />
                        </RequireRole>,
                      )}
                    />
                    <Route path="/places/new" element={authed(<PlaceFormPage mode="create" />)} />
                    <Route path="/places/:id" element={authed(<PlaceDetailPage />)} />
                    <Route
                      path="/places/:id/edit"
                      element={authed(<PlaceFormPage mode="edit" />)}
                    />
                    <Route
                      path="/places/:id/propose"
                      element={authed(<PlaceFormPage mode="propose" />)}
                    />
                    <Route
                      path="/places/:id/history"
                      element={authed(
                        <RequireRole minRole="manager">
                          <PlaceHistoryPage />
                        </RequireRole>,
                      )}
                    />
                    <Route
                      path="/places/:id/versions/:versionId"
                      element={authed(
                        <RequireRole minRole="manager">
                          <VersionDetailPage />
                        </RequireRole>,
                      )}
                    />
                    <Route path="/proposals/:id" element={authed(<ProposalDetailPage />)} />
                    <Route path="/tabs/*" element={<Navigate to="/home" replace />} />
                    <Route path="/" element={<Navigate to="/home" replace />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </IonRouterOutlet>
                </IonReactHashRouter>
              </FacetFilterProvider>
            </PlaceScopeProvider>
          </ConnectionProvider>
        </AuthProvider>
      </PersistQueryClientProvider>
    </IonApp>
  );
}
