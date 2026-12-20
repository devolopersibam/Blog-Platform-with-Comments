export const TRUSTED_EMAIL_PROVIDERS = [
  { name: 'Google', domains: ['gmail.com', 'googlemail.com'] },
  { name: 'Microsoft', domains: ['outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'outlook.in'] },
  { name: 'Zoho', domains: ['zoho.com', 'zohomail.com', 'zohomail.in'] },
  { name: 'Apple', domains: ['icloud.com', 'me.com', 'mac.com'] },
] as const;

export const TRUSTED_EMAIL_DOMAINS: ReadonlySet<string> = new Set(
  TRUSTED_EMAIL_PROVIDERS.flatMap((provider) => provider.domains)
);

export const DISPOSABLE_EMAIL_DOMAINS: ReadonlySet<string> = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  'guerrillamail.com',
  'guerrillamail.info',
  'guerrillamail.net',
  'guerrillamail.org',
  'sharklasers.com',
  'grr.la',
  '10minutemail.com',
  '10minutemail.net',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'throwawaymail.com',
  'trashmail.com',
  'trashmail.net',
  'getnada.com',
  'nada.email',
  'mohmal.com',
  'dispostable.com',
  'fakeinbox.com',
  'maildrop.cc',
  'mintemail.com',
  'emailondeck.com',
  'burnermail.io',
  'tempail.com',
  'inboxbear.com',
  'moakt.com',
  'tempr.email',
  'mailnesia.com',
  'mytemp.email',
  'spamgourmet.com',
  'mailcatch.com',
  'dropmail.me',
  'harakirimail.com',
  'anonbox.net',
  'internxt.com',
  'crazymailing.com',
]);

const DISPOSABLE_DOMAIN_PATTERNS = [
  'tempmail',
  'temp-mail',
  'throwaway',
  'disposable',
  'mailinator',
  'guerrilla',
  'yopmail',
  '10minute',
  'trashmail',
  'burnermail',
  'fakeinbox',
];

export interface EmailValidationResult {
  valid: boolean;
  normalizedEmail: string;
  domain: string;
  error?: string;
}

export const validateTrustedEmail = (rawEmail: string): EmailValidationResult => {
  const normalizedEmail = rawEmail.trim().toLowerCase();
  const atIdx = normalizedEmail.lastIndexOf('@');

  if (!normalizedEmail || atIdx <= 0 || atIdx === normalizedEmail.length - 1) {
    return {
      valid: false,
      normalizedEmail,
      domain: '',
      error: 'Please enter a valid email address.',
    };
  }

  const domain = normalizedEmail.slice(atIdx + 1);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalizedEmail)) {
    return {
      valid: false,
      normalizedEmail,
      domain,
      error: 'Please enter a valid email address format.',
    };
  }

  if (
    DISPOSABLE_EMAIL_DOMAINS.has(domain) ||
    DISPOSABLE_DOMAIN_PATTERNS.some((pattern) => domain.includes(pattern))
  ) {
    return {
      valid: false,
      normalizedEmail,
      domain,
      error: 'Temporary or disposable email addresses are blocked for security.',
    };
  }

  if (!TRUSTED_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: false,
      normalizedEmail,
      domain,
      error:
        'Only trusted email providers are allowed: Google (gmail.com), Microsoft (outlook/hotmail/live), Zoho, or Apple (icloud.com).',
    };
  }

  return { valid: true, normalizedEmail, domain };
};

export const assertTrustedEmail = (rawEmail: string): string => {
  const result = validateTrustedEmail(rawEmail);
  if (!result.valid) {
    throw new Error(result.error || 'Unsupported email provider.');
  }
  return result.normalizedEmail;
};

// Layered Brute-Force & Rate-Limit Protection
interface RateLimitEntry {
  attempts: number;
  windowStart: number;
  lockedUntil: number;
}

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const ACTION_COOLDOWN_MS = 60 * 1000;

const getRateKey = (scope: string, identifier: string) =>
  `journal_sec_rl_${scope}_${identifier.trim().toLowerCase()}`;

const readRateEntry = (key: string): RateLimitEntry => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { attempts: 0, windowStart: Date.now(), lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<RateLimitEntry>;
    return {
      attempts: typeof parsed.attempts === 'number' ? parsed.attempts : 0,
      windowStart: typeof parsed.windowStart === 'number' ? parsed.windowStart : Date.now(),
      lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
    };
  } catch {
    return { attempts: 0, windowStart: Date.now(), lockedUntil: 0 };
  }
};

const writeRateEntry = (key: string, entry: RateLimitEntry) => {
  try {
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
};

export const checkAuthRateLimit = (scope: string, identifier: string): void => {
  const key = getRateKey(scope, identifier);
  const entry = readRateEntry(key);
  const now = Date.now();

  if (entry.lockedUntil > now) {
    const mins = Math.ceil((entry.lockedUntil - now) / 60000);
    throw new Error(
      `Too many failed attempts. Account sign-in is temporarily locked for ${mins} ${
        mins === 1 ? 'minute' : 'minutes'
      }.`
    );
  }
};

export const recordAuthFailure = (scope: string, identifier: string): void => {
  const key = getRateKey(scope, identifier);
  const now = Date.now();
  const prev = readRateEntry(key);

  const withinWindow = now - prev.windowStart <= RATE_LIMIT_WINDOW_MS;
  const attempts = withinWindow ? prev.attempts + 1 : 1;
  const windowStart = withinWindow ? prev.windowStart : now;
  const lockedUntil = attempts >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;

  writeRateEntry(key, { attempts, windowStart, lockedUntil });
};

export const clearAuthRateLimit = (scope: string, identifier: string): void => {
  try {
    localStorage.removeItem(getRateKey(scope, identifier));
  } catch {
    // Ignore
  }
};

export const checkActionCooldown = (scope: string, identifier: string): boolean => {
  const key = getRateKey(`cd_${scope}`, identifier);
  const entry = readRateEntry(key);
  return entry.lockedUntil <= Date.now();
};

export const recordActionCooldown = (scope: string, identifier: string): void => {
  const key = getRateKey(`cd_${scope}`, identifier);
  const now = Date.now();
  writeRateEntry(key, {
    attempts: 1,
    windowStart: now,
    lockedUntil: now + ACTION_COOLDOWN_MS,
  });
};
