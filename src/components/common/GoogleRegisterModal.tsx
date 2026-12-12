import React, { useState } from 'react';
import { User as UserIcon, Mail, Sparkles, X } from 'lucide-react';
import { getAvatarUrl } from '../../lib/media';
import { Profile, User } from '../../types';

interface GoogleRegisterModalProps {
  isOpen: boolean;
  googleUser: User;
  initialProfile: Profile;
  onComplete: (displayName: string, avatarUrl: string, bio: string) => Promise<void>;
  onCancel: () => void;
}

export const GoogleRegisterModal: React.FC<GoogleRegisterModalProps> = ({
  isOpen,
  googleUser,
  initialProfile,
  onComplete,
  onCancel,
}) => {
  const [displayName, setDisplayName] = useState(initialProfile.display_name || '');
  const [avatarUrl, setAvatarUrl] = useState(
    initialProfile.avatar_url || getAvatarUrl(initialProfile.display_name || googleUser.id)
  );
  const [bio, setBio] = useState(initialProfile.bio || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Please enter a display name');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onComplete(displayName, avatarUrl, bio);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to complete registration');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-sm"
        onClick={onCancel}
      />

      <div className="relative w-full max-w-md bg-white/95 backdrop-blur-2xl rounded-3xl p-6 shadow-2xl border border-slate-200/80 space-y-5">
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <img
            src={avatarUrl}
            alt={displayName || 'Google Profile'}
            referrerPolicy="no-referrer"
            onError={() => {
              const fallback = getAvatarUrl(displayName || googleUser.id);
              if (avatarUrl !== fallback) setAvatarUrl(fallback);
            }}
            className="w-12 h-12 rounded-full object-cover border border-slate-200 shadow-2xs shrink-0 bg-slate-100"
          />
          <div>
            <div className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full mb-1">
              <Sparkles className="w-3 h-3" />
              <span>Google Account Detected</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">Complete Your Registration</h3>
          </div>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          We auto-filled your details from Google. No password is needed right now—you can set a
          password anytime later in your <strong>Account Profile</strong>.
        </p>

        {error && (
          <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Gmail ID
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                value={googleUser.email}
                readOnly
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-100/80 border border-slate-200 rounded-xl text-slate-600 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Display Name
            </label>
            <div className="relative">
              <UserIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Short Bio (Optional)
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={2}
              placeholder="Tell readers a bit about yourself..."
              className="w-full p-3 text-xs sm:text-sm bg-slate-50 border border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-black rounded-full transition disabled:opacity-50"
            >
              {submitting ? 'Creating Profile...' : 'Complete Registration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
