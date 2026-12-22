export const RECAPTCHA_SITE_KEY = (import.meta.env.RECAPTCHA_SITE_KEY || '').trim();

export type RecaptchaAction = 'login' | 'register' | 'forgot_password' | 'comment';

interface GrecaptchaInstance {
  ready: (cb: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
}

declare global {
  interface Window {
    grecaptcha?: GrecaptchaInstance;
  }
}

let scriptPromise: Promise<void> | null = null;

export const isLocalRecaptchaDisabled = (): boolean => {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return (
    import.meta.env.DEV ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host.endsWith('.local')
  );
};

export const loadRecaptchaScript = (): Promise<void> => {
  if (typeof window === 'undefined' || !RECAPTCHA_SITE_KEY || isLocalRecaptchaDisabled()) {
    return Promise.resolve();
  }
  const existing = document.querySelector<HTMLScriptElement>(
    'script[data-journal-recaptcha="true"]'
  );
  if (existing && window.grecaptcha) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load reCAPTCHA')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(RECAPTCHA_SITE_KEY)}`;
    script.async = true;
    script.defer = true;
    script.dataset.journalRecaptcha = 'true';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load reCAPTCHA'));
    document.head.appendChild(script);
  });

  return scriptPromise;
};

export const executeRecaptcha = async (action: RecaptchaAction): Promise<string | null> => {
  if (!RECAPTCHA_SITE_KEY || isLocalRecaptchaDisabled()) return null;
  try {
    await loadRecaptchaScript();
    const grecaptcha = window.grecaptcha;
    if (!grecaptcha) return null;

    return await new Promise<string>((resolve, reject) => {
      grecaptcha.ready(() => {
        try {
          grecaptcha
            .execute(RECAPTCHA_SITE_KEY, { action })
            .then(resolve)
            .catch(reject);
        } catch (err) {
          reject(err);
        }
      });
    });
  } catch {
    return null;
  }
};

export const verifyRecaptchaAction = async (action: RecaptchaAction): Promise<void> => {
  if (!RECAPTCHA_SITE_KEY || isLocalRecaptchaDisabled()) return;
  const token = await executeRecaptcha(action);
  if (!token) return;

  let res: Response;
  try {
    res = await fetch('/api/verify-recaptcha', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, action }),
    });
  } catch {
    // Allow graceful fallback when offline or API route is unreachable
    return;
  }

  if (res.status === 404) {
    // Local vite dev server does not run Vercel /api/* functions
    return;
  }

  const data = (await res.json().catch(() => ({}))) as {
    verified?: boolean;
    error?: string;
  };

  if (!res.ok || data.verified === false) {
    throw new Error(data.error || 'reCAPTCHA security check failed. Please try again.');
  }
};
