import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PwaInstallProvider } from './context/PwaInstallContext';
import { Navbar } from './components/common/Navbar';
import { AnnouncementBanner } from './components/common/AnnouncementBanner';
import { Footer } from './components/common/Footer';
import { ProtectedRoute, AdminRoute } from './components/common/ProtectedRoute';
import { PageTransition } from './components/common/MotionPrimitives';

import { HomePage } from './pages/HomePage';
import { BlogListPage } from './pages/BlogListPage';
import { PostDetailPage } from './pages/PostDetailPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { UnsubscribePage } from './pages/UnsubscribePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ContactPage } from './pages/ContactPage';
import { HelpPage } from './pages/HelpPage';
import { CreateEditPostPage } from './pages/CreateEditPostPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { AuthorProfilePage } from './pages/AuthorProfilePage';
import {
  PrivacyPolicyPage,
  TermsOfServicePage,
  CommunityGuidelinesPage,
  CopyrightPolicyPage,
  ModerationPolicyPage,
} from './pages/PolicyPages';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PwaInstallProvider>
          <div className="min-h-screen flex flex-col justify-between selection:bg-slate-900 selection:text-white">
          <AnnouncementBanner />
          <Navbar />
          <main className="flex-grow">
            <PageTransition>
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
            </PageTransition>
          </main>
          <Footer />
          </div>
        </PwaInstallProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
