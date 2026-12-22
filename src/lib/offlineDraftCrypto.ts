const DEVICE_SALT_KEY = 'journal_draft_device_salt';

interface EncryptedDraftEnvelope {
  v: 1;
  enc: 'AES-GCM';
  iv: string;
  data: string;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const toBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

const fromBase64 = (b64: string): Uint8Array<ArrayBuffer> => {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const getOrCreateDeviceSalt = (): Uint8Array<ArrayBuffer> => {
  try {
    const existing = window.localStorage.getItem(DEVICE_SALT_KEY);
    if (existing) return fromBase64(existing);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    window.localStorage.setItem(DEVICE_SALT_KEY, toBase64(salt));
    return salt;
  } catch {
    return textEncoder.encode('journal-offline-salt');
  }
};

const deriveUserDraftKey = async (userId: string): Promise<CryptoKey | null> => {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  try {
    const baseKey = await crypto.subtle.importKey(
      'raw',
      textEncoder.encode(`${userId}:${window.location.origin}:journal-draft-v1`),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: getOrCreateDeviceSalt(),
        iterations: 100_000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  } catch {
    return null;
  }
};

export const saveEncryptedLocalDraft = async <T extends object>(
  storageKey: string,
  userId: string,
  payload: T
): Promise<void> => {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(payload);
  const key = await deriveUserDraftKey(userId);
  if (!key) {
    window.localStorage.setItem(storageKey, serialized);
    return;
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    textEncoder.encode(serialized)
  );
  const envelope: EncryptedDraftEnvelope = {
    v: 1,
    enc: 'AES-GCM',
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(cipherBuffer)),
  };
  window.localStorage.setItem(storageKey, JSON.stringify(envelope));
};

export const loadEncryptedLocalDraft = async <T>(
  storageKey: string,
  userId: string
): Promise<T | null> => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EncryptedDraftEnvelope> & Record<string, unknown>;
    if (parsed.v === 1 && parsed.enc === 'AES-GCM' && parsed.iv && parsed.data) {
      const key = await deriveUserDraftKey(userId);
      if (!key) return null;
      const plainBuffer = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: fromBase64(parsed.iv) },
        key,
        fromBase64(parsed.data)
      );
      return JSON.parse(textDecoder.decode(plainBuffer)) as T;
    }
    // Backward-compatible fallback for legacy plaintext local drafts
    return parsed as unknown as T;
  } catch {
    return null;
  }
};

export const removeEncryptedLocalDraft = (storageKey: string): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors
  }
};
