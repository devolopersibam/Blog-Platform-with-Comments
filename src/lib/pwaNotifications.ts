const PHONE_NOTIF_ENABLED_KEY = 'journal_phone_notifications_enabled';
const NOTIFIED_IDS_KEY = 'journal_phone_notified_ids';

export function isPhoneNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getPhoneNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isPhoneNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export function getPhoneNotificationsEnabled(): boolean {
  if (!isPhoneNotificationSupported()) return false;
  try {
    return localStorage.getItem(PHONE_NOTIF_ENABLED_KEY) === 'true' && Notification.permission === 'granted';
  } catch {
    return false;
  }
}

export async function togglePhoneNotifications(enable: boolean): Promise<{
  enabled: boolean;
  permission: NotificationPermission | 'unsupported';
}> {
  if (!isPhoneNotificationSupported()) {
    return { enabled: false, permission: 'unsupported' };
  }

  if (!enable) {
    try {
      localStorage.setItem(PHONE_NOTIF_ENABLED_KEY, 'false');
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('journal:phone-notif-changed'));
    return { enabled: false, permission: Notification.permission };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  const granted = permission === 'granted';
  try {
    localStorage.setItem(PHONE_NOTIF_ENABLED_KEY, granted ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('journal:phone-notif-changed'));

  return { enabled: granted, permission };
}

export function getAlreadyNotifiedIds(): string[] {
  try {
    const raw = localStorage.getItem(NOTIFIED_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markIdsAsPhoneNotified(ids: string[]): void {
  try {
    const merged = Array.from(new Set([...getAlreadyNotifiedIds(), ...ids])).slice(-150);
    localStorage.setItem(NOTIFIED_IDS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage errors
  }
}

export async function showPwaPhoneNotification(params: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<void> {
  if (!isPhoneNotificationSupported() || Notification.permission !== 'granted') return;

  const targetUrl = params.url || '/';
  const options: NotificationOptions & { vibrate?: number[] } = {
    body: params.body,
    icon: '/pwa-192x192.png',
    badge: '/notification-badge-96x96.png',
    tag: params.tag || `journal-${Date.now()}`,
    vibrate: [120, 60, 120],
    data: { url: targetUrl },
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(params.title, options);
      return;
    }
  } catch {
    // Fall back to standard Notification API below
  }

  try {
    const n = new Notification(params.title, options);
    n.onclick = () => {
      window.focus();
      if (targetUrl.startsWith('/')) {
        window.location.href = targetUrl;
      }
      n.close();
    };
  } catch {
    // Ignore environments that disallow window Notification constructor
  }
}
