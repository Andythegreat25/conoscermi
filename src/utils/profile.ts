import { safeSetItem } from './storage';

/**
 * Il nome è facoltativo e resta su questo telefono, come la foto profilo.
 * Serve solo a salutarti nell'app: non viene mai inviato a nessuno.
 */
const NAME_KEY = 'profile_name';
export const MAX_NAME_LENGTH = 24;

/** Toglie gli spazi in eccesso e taglia alla lunghezza massima. */
export function cleanProfileName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
}

export function getProfileName(): string {
  try {
    return cleanProfileName(localStorage.getItem(NAME_KEY) ?? '');
  } catch {
    return '';
  }
}

/** Salva il nome. Un nome vuoto lo cancella. Restituisce il valore effettivo. */
export function setProfileName(raw: string): string {
  const name = cleanProfileName(raw);
  if (!name) {
    try {
      localStorage.removeItem(NAME_KEY);
    } catch {
      /* noop */
    }
    return '';
  }
  return safeSetItem(NAME_KEY, name) ? name : getProfileName();
}
