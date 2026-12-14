/**
 * The editor lives at the bare site root; shared cards live behind `#/t/...`.
 * A hash never reaches a static host, so this has to be a client-side gate —
 * it keeps casual visitors out of the studio, not a determined attacker.
 */
const STORAGE_KEY = 'xmas:studio:unlocked';
const UNLOCK_TTL = 7 * 24 * 60 * 60 * 1000;
const SALT = 'xmas-gate:';

/** sha256("xmas-gate:merry2026") — change both the password and this hash together. */
const PASSWORD_HASH = 'dc580408a1efdf5cef45af18c286c3b1956318132956c7624617c0c151536dbe';

export function isStudioUnlocked(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const at = Number(raw);
    return Number.isFinite(at) && Date.now() - at < UNLOCK_TTL;
  } catch {
    return false;
  }
}

export function rememberStudioUnlock(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    /* private mode: the gate simply asks again next visit */
  }
}

export function forgetStudioUnlock(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to clean up */
  }
}

async function digest(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const buffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function checkStudioPassword(input: string): Promise<boolean> {
  if (!input) return false;
  try {
    return (await digest(SALT + input)) === PASSWORD_HASH;
  } catch {
    return false;
  }
}
