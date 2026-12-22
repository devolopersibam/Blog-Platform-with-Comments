export const SESSION_INACTIVITY_LIMIT_MS = 10 * 24 * 60 * 60 * 1000; // 10 days
const LAST_ACTIVITY_KEY = 'journal_last_activity_at';
const TOUCH_THROTTLE_MS = 60_000;

let lastWriteMs = 0;

/**
 * Records the latest user activity timestamp in localStorage (throttled to 1 write/min
 * unless `force` is true) for 10-day inactivity session expiration.
 */
export const touchSessionActivity = (force = false): void => {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (!force && now - lastWriteMs < TOUCH_THROTTLE_MS) return;
  lastWriteMs = now;
  try {
    window.localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
  } catch {
    // Ignore storage quota/private-mode errors
  }
};

/**
 * Returns true if a recorded session activity timestamp exists and has exceeded
 * the 10-day inactivity window.
 */
export const isSessionInactiveExpired = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(LAST_ACTIVITY_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || ts <= 0) return false;
    return Date.now() - ts > SESSION_INACTIVITY_LIMIT_MS;
  } catch {
    return false;
  }
};

export const clearSessionActivity = (): void => {
  lastWriteMs = 0;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {
    // Ignore storage errors
  }
};
