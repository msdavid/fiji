const FINGERPRINT_STORAGE_KEY = 'deviceFingerprintId';
const DEVICE_TOKEN_STORAGE_KEY = 'deviceToken';
const DEVICE_TOKEN_EXPIRY_STORAGE_KEY = 'deviceTokenExpiresAt';

function getOrCreatePersistentId(): string {
  let id = localStorage.getItem(FINGERPRINT_STORAGE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(FINGERPRINT_STORAGE_KEY, id);
  }
  return id;
}

export function generateDeviceFingerprint(): string {
  if (typeof window === 'undefined') {
    return '';
  }

  const persistentId = getOrCreatePersistentId();
  const signals = [
    persistentId,
    navigator.userAgent,
    navigator.language,
    navigator.platform,
    String(screen.width),
    String(screen.height),
    String(screen.colorDepth),
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ].join('|');

  let hash = 0;
  for (let i = 0; i < signals.length; i++) {
    hash = (hash << 5) - hash + signals.charCodeAt(i);
    hash |= 0;
  }

  return `${persistentId}-${Math.abs(hash).toString(16)}`;
}

export function storeDeviceToken(token: string, expiresAt: Date): void {
  if (typeof window === 'undefined') {
    return;
  }
  localStorage.setItem(DEVICE_TOKEN_STORAGE_KEY, token);
  localStorage.setItem(DEVICE_TOKEN_EXPIRY_STORAGE_KEY, expiresAt.toISOString());
}

export function clearDeviceToken(): void {
  if (typeof window === 'undefined') {
    return;
  }
  localStorage.removeItem(DEVICE_TOKEN_STORAGE_KEY);
  localStorage.removeItem(DEVICE_TOKEN_EXPIRY_STORAGE_KEY);
}

export function isDeviceTokenValid(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const token = localStorage.getItem(DEVICE_TOKEN_STORAGE_KEY);
  const expiresAt = localStorage.getItem(DEVICE_TOKEN_EXPIRY_STORAGE_KEY);
  if (!token || !expiresAt) {
    return false;
  }
  return new Date(expiresAt).getTime() > Date.now();
}
