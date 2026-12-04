import { failedSinceUnlock, resetFailedCount } from './pin';
import { safeSetItem } from './storage';

/**
 * Registro degli accessi: l'ultimo sblocco e i tentativi sbagliati nel frattempo.
 * Resta sul dispositivo, come tutto il resto.
 */

const LAST_UNLOCK_KEY = 'last_unlock_at';
const PREVIOUS_UNLOCK_KEY = 'previous_unlock_at';

const readTime = (key: string): number | null => {
  const value = Number(localStorage.getItem(key));
  return Number.isFinite(value) && value > 0 ? value : null;
};

export interface UnlockRecord {
  /** Tentativi di PIN sbagliati dall'accesso precedente. */
  failed: number;
  /** Quando c'era stato l'accesso precedente, se c'è mai stato. */
  previous: number | null;
}

/** Va chiamata a ogni sblocco riuscito (con PIN o con il telefono). */
export function recordUnlock(): UnlockRecord {
  const failed = failedSinceUnlock();
  const previous = readTime(LAST_UNLOCK_KEY);
  if (previous) safeSetItem(PREVIOUS_UNLOCK_KEY, String(previous));
  safeSetItem(LAST_UNLOCK_KEY, String(Date.now()));
  resetFailedCount();
  return { failed, previous };
}

/** L'accesso prima di quello in corso. */
export function previousUnlockAt(): number | null {
  return readTime(PREVIOUS_UNLOCK_KEY);
}

export function lastBackupAt(): number | null {
  return readTime('last_backup_at');
}

const DAY_MS = 86_400_000;

/** Quanto tempo fa, in italiano e in poche parole. */
export function timeAgo(ms: number, now = Date.now()): string {
  const days = Math.floor((now - ms) / DAY_MS);
  if (days <= 0) return 'oggi';
  if (days === 1) return 'ieri';
  if (days < 30) return `${days} giorni fa`;
  const months = Math.floor(days / 30);
  return months === 1 ? '1 mese fa' : `${months} mesi fa`;
}
