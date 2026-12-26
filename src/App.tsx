import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PwaInstallProvider } from './context/PwaInstallContext';
import { Navbar } from './components/common/Navbar';
import { OfflineBanner } from './components/common/OfflineBanner';
import { AnnouncementBanner } from './components/common/AnnouncementBanner';
import { Footer } from './components/common/Footer';
import { PwaBottomNav } from './components/common/PwaBottomNav';
import { NewUserNotificationModal } from './components/common/NewUserNotificationModal';
import { ProtectedRoute, AdminRoute } from './components/common/ProtectedRoute';
import { PageTransition } from './components/common/MotionPrimitives';
import { HomePage } from './pages/HomePage';

const BlogListPage = lazy(() => import('./pages/BlogListPage').then((m) => ({ default: m.BlogListPage })));
const PostDetailPage = lazy(() => import('./pages/PostDetailPage').then((m) => ({ default: m.PostDetailPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })));
const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage').then((m) => ({ default: m.UnsubscribePage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const HelpPage = lazy(() => import('./pages/HelpPage').then((m) => ({ default: m.HelpPage })));
const CreateEditPostPage = lazy(() => import('./pages/CreateEditPostPage').then((m) => ({ default: m.CreateEditPostPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const AdminPanelPage = lazy(() => import('./pages/AdminPanelPage').then((m) => ({ default: m.AdminPanelPage })));
const AuthorProfilePage = lazy(() => import('./pages/AuthorProfilePage').then((m) => ({ default: m.AuthorProfilePage })));
const PrivacyPolicyPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsOfServicePage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.TermsOfServicePage })));
const CommunityGuidelinesPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.CommunityGuidelinesPage })));
const CopyrightPolicyPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.CopyrightPolicyPage })));
const ModerationPolicyPage = lazy(() => import('./pages/PolicyPages').then((m) => ({ default: m.ModerationPolicyPage })));

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PwaInstallProvider>
          <div className="min-h-screen flex flex-col justify-between selection:bg-slate-900 selection:text-white">
          <OfflineBanner />
          <AnnouncementBanner />
          <Navbar />
          <main className="flex-grow">
            <PageTransition>
              <Suspense
                fallback={
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-xs text-slate-500">
                    Loading...
                  </div>
                }
              >
                <Routes>
              {/* Public Routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/blog" element={<BlogListPage />} />
              <Route path="/post/:slug" element={<PostDetailPage />} />
              <Route path="/author/:authorId" element={<AuthorProfilePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/auth/action" element={<ResetPasswordPage />} />
              <Route path="/unsubscribe" element={<UnsubscribePage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
              <Route path="/terms-of-service" element={<TermsOfServicePage />} />
              <Route path="/community-guidelines" element={<CommunityGuidelinesPage />} />
              <Route path="/copyright-policy" element={<CopyrightPolicyPage />} />
              <Route path="/moderation-policy" element={<ModerationPolicyPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/help" element={<HelpPage />} />

              {/* Protected Author Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/create-post"
                element={
                  <ProtectedRoute>
                    <CreateEditPostPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/edit-post/:id"
                element={
                  <ProtectedRoute>
                    <CreateEditPostPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/editorial-console"
                element={
                  <AdminRoute>
                    <AdminPanelPage />
                  </AdminRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </PageTransition>
          </main>
          <Footer />
          <PwaBottomNav />
          <NewUserNotificationModal />
          </div>
        </PwaInstallProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
