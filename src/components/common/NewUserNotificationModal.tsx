import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BellRing, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  getPhoneNotificationsEnabled,
  isPhoneNotificationSupported,
  togglePhoneNotifications,
} from '../../lib/pwaNotifications';

const NEW_USER_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours from signup
const PROMPT_SEEN_PREFIX = 'journal_notif_prompt_seen_';

function hasSeenPrompt(userId: string): boolean {
  try {
    return localStorage.getItem(`${PROMPT_SEEN_PREFIX}${userId}`) === 'true';
  } catch {
    return true;
  }
}

function markPromptSeen(userId: string): void {
  try {
    localStorage.setItem(`${PROMPT_SEEN_PREFIX}${userId}`, 'true');
  } catch {
    // Ignore storage errors
  }
}

/**
 * One-time notification On/Off pop-up shown to newly signed-up users.
 * Includes a close button and persists dismissal per user in localStorage.
 */
export const NewUserNotificationModal: React.FC = () => {
  const { user, profile, loading } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorNote, setErrorNote] = useState<string | null>(null);

  const isEligible = (() => {
    if (loading || !user?.id || !profile?.created_at) return false;
    if (!isPhoneNotificationSupported()) return false;
    if (getPhoneNotificationsEnabled()) return false;
    if (hasSeenPrompt(user.id)) return false;

    const createdMs = new Date(profile.created_at).getTime();
    if (Number.isNaN(createdMs)) return false;
    const ageMs = Date.now() - createdMs;
    return ageMs >= 0 && ageMs <= NEW_USER_WINDOW_MS;
  })();

  const isOpen = isEligible && !dismissed;

  useEffect(() => {
    if (!isOpen || !user?.id) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        markPromptSeen(user.id);
        setDismissed(true);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, user?.id]);

  if (!isOpen || !user?.id) {
    return null;
  }

  const handleClose = () => {
    markPromptSeen(user.id);
    setDismissed(true);
  };

  const handleTurnOn = async () => {
    setSubmitting(true);
    setErrorNote(null);
    const result = await togglePhoneNotifications(true);
    setSubmitting(false);

    if (result.enabled) {
      markPromptSeen(user.id);
      setDismissed(true);
      return;
    }

    if (result.permission === 'denied') {
      setErrorNote('Notifications are blocked in your browser settings. You can enable them later.');
      markPromptSeen(user.id);
      return;
    }

    markPromptSeen(user.id);
    setDismissed(true);
  };

  const handleKeepOff = async () => {
    await togglePhoneNotifications(false);
    markPromptSeen(user.id);
    setDismissed(true);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 backdrop-blur-sm journal-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-user-notif-title"
    >
      <div className="relative w-full max-w-sm rounded-2xl bg-white border border-slate-200/80 shadow-2xl p-6 journal-modal-enter">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close notification prompt"
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" strokeWidth={1.75} />
        </button>

        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-900 flex items-center justify-center mb-4">
          <BellRing className="w-5 h-5" strokeWidth={1.5} />
        </div>

        <h2
          id="new-user-notif-title"
          className="text-base font-semibold text-slate-900 tracking-tight pr-6"
        >
          Turn on notifications
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
          Get alerts for replies, announcements, and your welcome message. You can switch notifications On or Off anytime from the bell menu.
        </p>

        {errorNote && (
          <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200/70 rounded-xl px-3 py-2">
            {errorNote}
          </p>
        )}

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={handleTurnOn}
            className="flex-1 py-2.5 px-4 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-black disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Enabling...' : 'Turn On'}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleKeepOff}
            className="flex-1 py-2.5 px-4 rounded-full text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            Keep Off
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
