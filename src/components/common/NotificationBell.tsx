import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellRing, CheckCheck, ExternalLink } from 'lucide-react';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import {
  getAlreadyNotifiedIds,
  getPhoneNotificationPermission,
  getPhoneNotificationsEnabled,
  isPhoneNotificationSupported,
  markIdsAsPhoneNotified,
  showPwaPhoneNotification,
  togglePhoneNotifications,
} from '../../lib/pwaNotifications';
import { SiteNotification } from '../../types';

const READ_STORAGE_KEY = 'journal_read_notification_ids';
const WELCOME_DELAY_MS = 5 * 60 * 1000; // 5 minutes after signup
const WELCOME_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // visible for 30 days

function loadReadIds(): string[] {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveReadIds(ids: string[]): void {
  try {
    localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(ids.slice(-100)));
  } catch {
    // Ignore storage quota errors
  }
}

function getSafeNotificationLink(raw?: string): { type: 'internal' | 'external'; href: string } | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { type: 'internal', href: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { type: 'external', href: parsed.toString() };
    }
  } catch {
    return null;
  }
  return null;
}

function formatRelativeTime(iso: string): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';
  const diffMin = Math.floor((Date.now() - time) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(iso).toLocaleDateString();
}

export const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [broadcasts, setBroadcasts] = useState<SiteNotification[]>([]);
  const [userNotifs, setUserNotifs] = useState<SiteNotification[]>([]);
  const [adminNotifs, setAdminNotifs] = useState<SiteNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>(loadReadIds);
  const [phoneEnabled, setPhoneEnabled] = useState<boolean>(getPhoneNotificationsEnabled);
  const [phoneNotice, setPhoneNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hasSeededNotifiedRef = useRef<boolean>(false);

  const phoneSupported = isPhoneNotificationSupported();
  const phonePermission = getPhoneNotificationPermission();

  useEffect(() => {
    if (!db || !isFirebaseConfigured()) return;

    let unsubscribe: (() => void) | undefined;
    const timerId = window.setTimeout(() => {
      if (!db) return;
      const q = query(collection(db, 'notifications'), orderBy('created_at', 'desc'), limit(25));
      unsubscribe = onSnapshot(
        q,
        (snap) => {
          const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as SiteNotification));
          setBroadcasts(items);
        },
        (err) => {
          console.warn('Unable to listen to notifications:', err);
        }
      );
    }, 1500);

    return () => {
      window.clearTimeout(timerId);
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!db || !isFirebaseConfigured() || !user?.id) return;

    const q = query(collection(db, 'user_notifications'), where('user_id', '==', user.id));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map(
          (d) =>
            ({
              id: `user_${d.id}`,
              created_by: 'support',
              ...(d.data() as Omit<SiteNotification, 'id' | 'created_by'>),
            }) as SiteNotification
        );
        setUserNotifs(items);
      },
      (err) => {
        console.warn('Unable to listen to user notifications:', err);
      }
    );

    return () => unsubscribe();
  }, [user?.id]);

  useEffect(() => {
    if (!db || !isFirebaseConfigured() || !isAdmin) return;

    const q = query(
      collection(db, 'admin_notifications'),
      orderBy('created_at', 'desc'),
      limit(20)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map(
          (d) =>
            ({
              id: `admin_${d.id}`,
              created_by: 'contact',
              ...(d.data() as Omit<SiteNotification, 'id' | 'created_by'>),
            }) as SiteNotification
        );
        setAdminNotifs(items);
      },
      (err) => {
        console.warn('Unable to listen to admin notifications:', err);
      }
    );

    return () => unsubscribe();
  }, [isAdmin]);

  // Keep phoneEnabled synced with one-time signup prompt
  useEffect(() => {
    const syncPhoneState = () => setPhoneEnabled(getPhoneNotificationsEnabled());
    window.addEventListener('journal:phone-notif-changed', syncPhoneState);
    return () => window.removeEventListener('journal:phone-notif-changed', syncPhoneState);
  }, []);

  // Schedule 5-minute post-signup welcome notification trigger while user is active
  useEffect(() => {
    if (!user?.id || !profile?.created_at) return;
    const signupMs = new Date(profile.created_at).getTime();
    if (Number.isNaN(signupMs)) return;

    const welcomeStartMs = signupMs + WELCOME_DELAY_MS;
    const currentMs = Date.now();
    setNowMs(currentMs);

    if (currentMs >= welcomeStartMs) return;

    const remainingMs = welcomeStartMs - currentMs;
    const timerId = window.setTimeout(() => {
      setNowMs(Date.now());
    }, remainingMs);

    return () => window.clearTimeout(timerId);
  }, [user?.id, profile?.created_at]);

  const welcomeNotification = useMemo<SiteNotification | null>(() => {
    if (!user?.id || !profile?.created_at) return null;
    const signupMs = new Date(profile.created_at).getTime();
    if (Number.isNaN(signupMs)) return null;

    const welcomeStartMs = signupMs + WELCOME_DELAY_MS;
    const welcomeEndMs = welcomeStartMs + WELCOME_DURATION_MS;
    if (nowMs < welcomeStartMs || nowMs >= welcomeEndMs) return null;

    const displayName = (profile.display_name || user.displayName || 'Writer').trim();
    return {
      id: `welcome_${user.id}`,
      title: `Welcome to Journal, ${displayName}`,
      message: `Hi ${displayName}, your profile is ready. Explore articles or publish your first post.`,
      link: '/create-post',
      created_at: new Date(welcomeStartMs).toISOString(),
      created_by: 'welcome',
    };
  }, [user?.id, user?.displayName, profile?.created_at, profile?.display_name, nowMs]);

  const notifications = useMemo(() => {
    const activeUserNotifs = user?.id ? userNotifs : [];
    const activeAdminNotifs = isAdmin ? adminNotifs : [];
    const combined = [
      ...(welcomeNotification ? [welcomeNotification] : []),
      ...activeAdminNotifs,
      ...activeUserNotifs,
      ...broadcasts,
    ];
    return combined.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [user?.id, isAdmin, welcomeNotification, adminNotifs, userNotifs, broadcasts]);

  // Send native phone/PWA notifications for newly arrived items when enabled
  useEffect(() => {
    if (notifications.length === 0) return;

    const alreadyNotified = getAlreadyNotifiedIds();
    if (!hasSeededNotifiedRef.current) {
      hasSeededNotifiedRef.current = true;
      if (alreadyNotified.length === 0) {
        markIdsAsPhoneNotified(notifications.map((n) => n.id));
        return;
      }
    }

    const freshItems = notifications.filter(
      (n) => !alreadyNotified.includes(n.id) && !readIds.includes(n.id)
    );
    if (freshItems.length === 0) return;

    markIdsAsPhoneNotified(freshItems.map((n) => n.id));

    if (!phoneEnabled) return;

    for (const item of freshItems.slice(0, 3)) {
      const safeLink = getSafeNotificationLink(item.link);
      void showPwaPhoneNotification({
        title: item.title,
        body: item.message,
        url: safeLink?.type === 'internal' ? safeLink.href : '/',
        tag: item.id,
      });
    }
  }, [notifications, phoneEnabled, readIds]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const markRead = (id: string) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveReadIds(next);
      return next;
    });
  };

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    saveReadIds(allIds);
  };

  const handleTogglePhone = async () => {
    const nextTarget = !phoneEnabled;
    const result = await togglePhoneNotifications(nextTarget);
    setPhoneEnabled(result.enabled);

    if (nextTarget && result.enabled) {
      setPhoneNotice('Device alerts enabled');
      markIdsAsPhoneNotified(notifications.map((n) => n.id));
      void showPwaPhoneNotification({
        title: 'Journal Notifications Enabled',
        body: 'You will now receive updates in your notification panel.',
        url: '/help#my-tickets',
        tag: 'journal-phone-optin',
      });
    } else if (nextTarget && result.permission === 'denied') {
      setPhoneNotice('Blocked in browser settings');
    } else if (!nextTarget) {
      setPhoneNotice('Device alerts turned off');
    }

    window.setTimeout(() => setPhoneNotice(null), 3000);
  };

  const handleNotificationClick = (item: SiteNotification) => {
    markRead(item.id);
    const safeLink = getSafeNotificationLink(item.link);
    if (!safeLink) return;
    setOpen(false);
    if (safeLink.type === 'internal') {
      navigate(safeLink.href);
    } else {
      window.open(safeLink.href, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        aria-expanded={open}
        data-tooltip={open ? undefined : 'Notifications'}
        data-tooltip-pos="bottom"
        className={`relative inline-flex items-center justify-center w-8 h-8 rounded-full transition-colors cursor-pointer ${
          open
            ? 'bg-slate-900 text-white'
            : 'text-slate-600 bg-slate-100/80 hover:bg-slate-200/80 hover:text-slate-900'
        }`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[11px] font-semibold flex items-center justify-center ring-2 ring-white tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-[72px] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200/90 z-50 origin-top sm:origin-top-right journal-modal-enter overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
              <p className="text-[11px] text-slate-500">
                {phoneNotice
                  ? phoneNotice
                  : unreadCount > 0
                    ? `${unreadCount} unread updates`
                    : 'All caught up'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {phoneSupported && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={phoneEnabled}
                  aria-label="Toggle device notifications"
                  onClick={() => void handleTogglePhone()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer"
                >
                  <BellRing className="w-3 h-3 text-slate-600" />
                  <span className="text-[11px] font-medium text-slate-700">Alerts</span>
                  <span
                    className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                      phoneEnabled ? 'bg-slate-900' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-2xs transition-transform ${
                        phoneEnabled ? 'translate-x-3.5' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                </button>
              )}

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Mark all read</span>
                </button>
              )}
            </div>
          </div>

          {phoneSupported && !phoneEnabled && (
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 shrink-0 mt-0.5">
                  <BellRing className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    Turn on device notifications
                  </p>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                    {phonePermission === 'denied'
                      ? 'Notifications are blocked in browser settings. Allow them to get device alerts.'
                      : 'Receive updates and support replies in your desktop or mobile notification panel.'}
                  </p>
                </div>
              </div>
              {phonePermission !== 'denied' && (
                <button
                  type="button"
                  onClick={() => void handleTogglePhone()}
                  className="px-3 py-1.5 rounded-full bg-slate-900 hover:bg-black text-white text-[11px] font-semibold transition-colors shrink-0 cursor-pointer"
                >
                  Turn On
                </button>
              )}
            </div>
          )}

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Bell className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-medium text-slate-600">No notifications yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Platform announcements and support replies will appear here.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isUnread = !readIds.includes(item.id);
                const safeLink = getSafeNotificationLink(item.link);
                return (
                  <div
                    key={item.id}
                    onClick={() => handleNotificationClick(item)}
                    className={`px-4 py-3 transition-colors ${
                      isUnread ? 'bg-slate-50/90' : 'bg-white'
                    } ${safeLink ? 'hover:bg-slate-100/70 cursor-pointer' : 'hover:bg-slate-50/60'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-slate-900 shrink-0" aria-hidden="true" />
                        )}
                        <p className="text-xs font-semibold text-slate-900 truncate">{item.title}</p>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {formatRelativeTime(item.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed break-words">
                      {item.message}
                    </p>
                    {safeLink && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-900 mt-1.5">
                        <span>
                          {safeLink.href.startsWith('/help')
                            ? 'View reply'
                            : safeLink.href.startsWith('/editorial-console')
                              ? 'Open in Admin Panel'
                              : 'Open link'}
                        </span>
                        <ExternalLink className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
