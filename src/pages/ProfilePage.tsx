import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { Toast } from '../components/common/Toast';
import { MediaPickerModal } from '../components/common/MediaPickerModal';
import { ForgotPasswordModal } from '../components/common/ForgotPasswordModal';
import { PwaInstallCard } from '../components/common/PwaInstallCard';
import { getAvatarUrl } from '../lib/media';
import { normalizeLinkedInUrl } from '../lib/moderation';
import { Save, User, Camera, Mail, Image as ImageIcon, KeyRound, Lock, Briefcase, LifeBuoy } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();

  const [displayName, setDisplayName] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [bio, setBio] = useState<string>('');
  const [linkedinUrl, setLinkedinUrl] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [updatingPassword, setUpdatingPassword] = useState<boolean>(false);
  const [hasPassword, setHasPassword] = useState<boolean>(() => authService.hasPasswordProvider());
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState<boolean>(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name || '');
      setAvatarUrl(profile.avatar_url || '');
      setBio(profile.bio || '');
      setLinkedinUrl(profile.linkedin_url || '');
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const normalizedLinkedin = normalizeLinkedInUrl(linkedinUrl);
      await updateProfile({
        display_name: displayName,
        avatar_url: avatarUrl,
        bio,
        linkedin_url: normalizedLinkedin,
      });
      setLinkedinUrl(normalizedLinkedin);
      setToastMessage('Profile settings updated successfully');
    } catch (err: any) {
      setToastMessage(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasPassword && !currentPassword) {
      setToastMessage('Please enter your current password');
      return;
    }
    if (newPassword.length < 6) {
      setToastMessage('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setToastMessage('Passwords do not match');
      return;
    }

    setUpdatingPassword(true);
    try {
      await authService.setOrUpdatePassword(newPassword, currentPassword);
      setHasPassword(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setToastMessage(
        hasPassword
          ? 'Password updated successfully.'
          : 'Password saved! You can now sign in with Email & Password as well.'
      );
    } catch (err: any) {
      if (err?.code === 'auth/requires-recent-login' && user?.email) {
        setToastMessage('For security, please use "Send Password Reset Email" or re-sign in first.');
      } else {
        setToastMessage(err.message || 'Failed to update password');
      }
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {toastMessage && (
        <Toast
          message={toastMessage}
          type="info"
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="apple-card p-5 sm:p-8 bg-white/90">
        <div className="pb-5 mb-6 border-b border-slate-200/60 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
              Account Profile
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage your author identity and public details
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/help"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200/80 hover:bg-slate-50 rounded-full transition-[background-color,transform] duration-150 active:scale-[0.98]"
            >
              <LifeBuoy className="w-3.5 h-3.5 text-slate-600" />
              <span>Help</span>
            </Link>
            <span
              className={`px-3 py-1 text-xs font-medium rounded-full border ${
                profile?.role === 'admin'
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
                  : 'bg-slate-100 text-slate-700 border-slate-200/80'
              }`}
            >
              {profile?.role === 'admin' ? 'Admin' : 'Author'}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Avatar Preview */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-3.5 min-w-0">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="relative group shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-slate-900/20 cursor-pointer"
                data-tooltip="Choose profile picture"
                aria-label="Choose profile picture"
              >
                <img
                  src={avatarUrl || getAvatarUrl(user?.id || 'user')}
                  alt="Avatar Preview"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    const fallback = getAvatarUrl(displayName || user?.id || 'user');
                    if (avatarUrl !== fallback) setAvatarUrl(fallback);
                  }}
                  className="w-16 h-16 rounded-full object-cover border border-slate-200 shadow-sm group-hover:opacity-80 transition-opacity bg-slate-100"
                />
                <span className="absolute inset-0 rounded-full bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <Camera className="w-4 h-4" />
                </span>
              </button>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-slate-900">Profile Picture</h4>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                  Displayed next to your published essays and comments
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200/80 rounded-full transition-colors shadow-2xs shrink-0 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Choose Picture</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Display Name
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="Alex Rivera"
                required
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Short Author Bio
            </label>
            <textarea
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="Design Systems Lead & Writer..."
              rows={3}
              className="w-full p-3 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              LinkedIn Profile URL (Optional)
            </label>
            <div className="relative">
              <Briefcase className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="url"
                value={linkedinUrl}
                onChange={e => setLinkedinUrl(e.target.value)}
                placeholder="https://www.linkedin.com/in/your-handle"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Displayed as a LinkedIn badge in your author bio and articles
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Email Address (Read Only)
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-100/70 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex items-center justify-end pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Password & Sign-In Security */}
      <div className="apple-card p-5 sm:p-8 bg-white/90">
        <div className="pb-5 mb-6 border-b border-slate-200/60 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-slate-700" />
              <span>{hasPassword ? 'Update Password' : 'Set a Login Password'}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {hasPassword
                ? 'Change your email & password sign-in credentials'
                : 'You signed in with Google. Set a password here to also sign in with your Email ID & Password.'}
            </p>
          </div>
          <span
            className={`self-start px-2.5 py-1 text-[11px] font-medium rounded-full border shrink-0 ${
              hasPassword
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                : 'bg-amber-50 text-amber-800 border-amber-200/80'
            }`}
          >
            {hasPassword ? 'Password Enabled' : 'Google Only'}
          </span>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {hasPassword && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Current Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  minLength={6}
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  minLength={6}
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setForgotPasswordOpen(true)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline self-center sm:self-auto cursor-pointer"
            >
              Forgot Password?
            </button>
            <button
              type="submit"
              disabled={updatingPassword}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>
                {updatingPassword
                  ? 'Updating...'
                  : hasPassword
                    ? 'Update Password'
                    : 'Set Password'}
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* PWA Install Option (hidden in PWA standalone mode or after install) */}
      <PwaInstallCard
        variant="section"
        onInstalled={() => setToastMessage('Journal App installed successfully')}
      />

      <MediaPickerModal
        isOpen={pickerOpen}
        mode="avatar"
        currentUrl={avatarUrl}
        onSelect={(url) => setAvatarUrl(url)}
        onClose={() => setPickerOpen(false)}
      />

      {forgotPasswordOpen && (
        <ForgotPasswordModal
          isOpen={true}
          initialEmail={user?.email || ''}
          readOnlyEmail={true}
          onSuccess={(sentEmail) =>
            setToastMessage(`Password reset link sent to ${sentEmail}`)
          }
          onClose={() => setForgotPasswordOpen(false)}
        />
      )}
    </div>
  );
};
