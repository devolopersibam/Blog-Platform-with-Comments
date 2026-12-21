import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { Megaphone } from 'lucide-react';
import { db, isFirebaseConfigured } from '../../lib/firebase';
import { PlatformSettings } from '../../types';

/**
 * Displays the admin-configured site-wide announcement banner across all pages
 * when enabled and non-empty. Updates in real time via Firestore onSnapshot.
 */
export const AnnouncementBanner: React.FC = () => {
  const [notice, setNotice] = useState<string>('');
  const [enabled, setEnabled] = useState<boolean>(true);

  useEffect(() => {
    if (!db || !isFirebaseConfigured()) return;

    let unsubscribe: (() => void) | undefined;
    const timerId = window.setTimeout(() => {
      if (!db) return;
      const settingsRef = doc(db, 'settings', 'platform');
      unsubscribe = onSnapshot(
        settingsRef,
        (snap) => {
          if (!snap.exists()) {
            setNotice('');
            return;
          }
          const data = snap.data() as Partial<PlatformSettings>;
          setNotice(typeof data.maintenance_notice === 'string' ? data.maintenance_notice : '');
          setEnabled(data.maintenance_notice_enabled !== false);
        },
        (err) => {
          console.warn('Unable to listen to site announcement:', err);
        }
      );
    }, 1200);

    return () => {
      window.clearTimeout(timerId);
      unsubscribe?.();
    };
  }, []);

  const trimmed = notice.trim();
  if (!enabled || !trimmed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full bg-slate-900 text-white border-b border-slate-800 px-4 py-2.5 text-xs sm:text-sm"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 text-center">
        <Megaphone className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
        <p className="font-medium leading-snug">{trimmed}</p>
      </div>
    </div>
  );
};
