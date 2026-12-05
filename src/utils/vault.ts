import { safeSetItem } from './storage';

/**
 * Cifratura dei dati sul dispositivo.
 *
 * Diario, note serali e chat degli Echi restano in localStorage con le stesse chiavi di prima,
 * ma il valore è una "busta" cifrata: `enc1:<iv>.<testo cifrato>` (AES-256-GCM).
 *
 * Come funziona la chiave:
 * - Una chiave dei dati casuale (DEK) cifra tutto. Non si salva mai in chiaro.
 * - La DEK è "chiusa" due volte, dentro `vault_meta`: con una chiave ricavata dal PIN e con una
 *   ricavata dalla chiave di recupero. Cambiare PIN significa solo richiudere la DEK.
 * - Dopo lo sblocco la DEK sta solo in memoria. Chiudere l'app la fa sparire.
 *
 * Limite onesto: il PIN ha 6 cifre, quindi chi copia i dati può provarle tutte con un computer
 * potente. La cifratura ferma chi legge i dati senza cercare di indovinare il PIN, non un
 * attacco deciso. Se perdi PIN e chiave di recupero i dati non si recuperano.
 */

const ENC_PREFIX = 'enc1:';
const META_KEY = 'vault_meta';
const PIN_ITERATIONS = 600_000;
const RECOVERY_ITERATIONS = 200_000;
const WRAP_AAD = 'conoscermi-dek';

/** Le chiavi cifrate: tutto ciò che è privato. Tema, orari e preferenze restano in chiaro. */
export const VAULT_KEYS = ['diary_entries', 'echo_persona', 'echo_messages', 'gemini_api_key'] as const;

interface Wrapped {
  iv: string;
  ct: string;
}

interface Meta {
  v: 1;
  pinSalt: string;
  pinIter: number;
  pinWrap: Wrapped;
  recSalt: string;
  recIter: number;
  recWrap: Wrapped;
}

let dekBytes: Uint8Array | null = null;
let dekKey: CryptoKey | null = null;

// ── Utilità ──────────────────────────────────────────────────────────────────

const enc = new TextEncoder();
const dec = new TextDecoder();

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const random = (n: number): Uint8Array => crypto.getRandomValues(new Uint8Array(n));

async function deriveKek(secret: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function wrap(kek: CryptoKey, raw: Uint8Array): Promise<Wrapped> {
  const iv = random(12);
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, additionalData: enc.encode(WRAP_AAD) as BufferSource },
    kek,
    raw as BufferSource,
  );
  return { iv: toBase64(iv), ct: toBase64(new Uint8Array(ct)) };
}

async function unwrap(kek: CryptoKey, wrapped: Wrapped): Promise<Uint8Array> {
  const raw = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(wrapped.iv) as BufferSource, additionalData: enc.encode(WRAP_AAD) as BufferSource },
    kek,
    fromBase64(wrapped.ct) as BufferSource,
  );
  return new Uint8Array(raw);
}

async function useDek(raw: Uint8Array): Promise<void> {
  dekBytes = raw;
  dekKey = await crypto.subtle.importKey('raw', raw as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

function readMeta(): Meta | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(META_KEY) || 'null');
    return parsed && parsed.v === 1 ? (parsed as Meta) : null;
  } catch {
    return null;
  }
}

// ── Stato ────────────────────────────────────────────────────────────────────

/** Il browser sa fare queste operazioni? Serve un contesto sicuro (https o localhost). */
export const vaultSupported = (): boolean => typeof crypto !== 'undefined' && !!crypto.subtle && window.isSecureContext;

export const vaultEnabled = (): boolean => localStorage.getItem(META_KEY) !== null;

/** La chiave dei dati è in memoria: si possono leggere e scrivere i dati. */
export const vaultUnlocked = (): boolean => dekKey !== null;

/** Toglie la chiave dalla memoria. */
export function lockVaultMemory(): void {
  dekBytes = null;
  dekKey = null;
}

// ── Chiave di recupero ───────────────────────────────────────────────────────

// Niente 0, O, 1, I, L: si leggono male e si copiano a mano
const RECOVERY_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** 20 caratteri in gruppi di 4, per esempio `ABCD-EFGH-JKMN-PQRS-TUVW`: circa 99 bit. */
export function generateRecoveryCode(): string {
  const bytes = random(20);
  let out = '';
  for (let i = 0; i < 20; i++) out += RECOVERY_ALPHABET[bytes[i] % RECOVERY_ALPHABET.length];
  return out.match(/.{4}/g)!.join('-');
}

/** Maiuscole, senza trattini né spazi: così si accetta anche se copiata male. */
export const normalizeRecoveryCode = (code: string): string => code.toUpperCase().replace(/[^A-Z0-9]/g, '');

// ── Sblocco ──────────────────────────────────────────────────────────────────

export async function unlockVaultWithPin(pin: string): Promise<boolean> {
  const meta = readMeta();
  if (!meta) return false;
  try {
    const kek = await deriveKek(pin, fromBase64(meta.pinSalt), meta.pinIter);
    await useDek(await unwrap(kek, meta.pinWrap));
    return true;
  } catch {
    return false;
  }
}

export async function unlockVaultWithRecovery(code: string): Promise<boolean> {
  const meta = readMeta();
  if (!meta) return false;
  try {
    const kek = await deriveKek(normalizeRecoveryCode(code), fromBase64(meta.recSalt), meta.recIter);
    await useDek(await unwrap(kek, meta.recWrap));
    return true;
  } catch {
    return false;
  }
}

// ── Cifrare e decifrare i valori ─────────────────────────────────────────────

async function encryptValue(key: string, plain: string): Promise<string> {
  if (!dekKey) throw new Error('VAULT_LOCKED');
  const iv = random(12);
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, additionalData: enc.encode(key) as BufferSource },
    dekKey,
    enc.encode(plain) as BufferSource,
  );
  return `${ENC_PREFIX}${toBase64(iv)}.${toBase64(new Uint8Array(ct))}`;
}

async function decryptValue(key: string, envelope: string): Promise<string> {
  if (!dekKey) throw new Error('VAULT_LOCKED');
  const [iv, ct] = envelope.slice(ENC_PREFIX.length).split('.');
  // Il nome della chiave è nei dati autenticati: un valore spostato sotto un'altra chiave non si apre
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(iv) as BufferSource, additionalData: enc.encode(key) as BufferSource },
    dekKey,
    fromBase64(ct) as BufferSource,
  );
  return dec.decode(plain);
}

const isEnvelope = (value: string | null): value is string => !!value && value.startsWith(ENC_PREFIX);

export type ReadResult<T> =
  | { ok: true; value: T | null }
  | { ok: false; reason: 'locked' | 'corrupt' };

/** Legge un valore privato, in chiaro o cifrato che sia. Non lancia: dice cosa è andato storto. */
export async function readPrivate<T>(key: string): Promise<ReadResult<T>> {
  const raw = localStorage.getItem(key);
  if (raw === null) return { ok: true, value: null };
  try {
    if (isEnvelope(raw)) {
      if (!dekKey) return { ok: false, reason: 'locked' };
      return { ok: true, value: JSON.parse(await decryptValue(key, raw)) as T };
    }
    return { ok: true, value: JSON.parse(raw) as T };
  } catch (error) {
    console.error('Lettura non riuscita per', key, error);
    return { ok: false, reason: 'corrupt' };
  }
}

// ── Scritture in coda ────────────────────────────────────────────────────────

// Cifrare richiede un attimo: senza coda un salvataggio vecchio potrebbe finire dopo uno nuovo
const queues = new Map<string, Promise<unknown>>();

function enqueue<T>(key: string, task: () => Promise<T>): Promise<T> {
  const previous = queues.get(key) ?? Promise.resolve();
  const next = previous.then(task, task);
  queues.set(key, next.catch(() => undefined));
  return next;
}

/** Aspetta che tutte le scritture in corso finiscano. */
export async function flushPrivateWrites(): Promise<void> {
  await Promise.all([...queues.values()]);
}

/**
 * Salva un valore privato. Senza cifratura scrive subito, come prima; con la cifratura attiva
 * lo cifra e lo mette in coda. Restituisce false se non è riuscito (spazio finito, chiave assente).
 */
export function writePrivate(key: string, value: unknown): Promise<boolean> {
  if (!vaultEnabled()) return Promise.resolve(safeSetItem(key, JSON.stringify(value)));
  if (!dekKey) {
    console.warn('Dati non salvati: chiave non in memoria', key);
    return Promise.resolve(false);
  }
  const json = JSON.stringify(value);
  return enqueue(key, async () => safeSetItem(key, await encryptValue(key, json))).catch((error) => {
    console.error('Salvataggio cifrato non riuscito per', key, error);
    return false;
  });
}

/** Cancella un valore privato, dopo le scritture ancora in coda. */
export function removePrivate(key: string): Promise<void> {
  return enqueue(key, async () => {
    localStorage.removeItem(key);
  });
}

// ── Attivare, disattivare, cambiare PIN ──────────────────────────────────────

export interface PreparedVault {
  recoveryCode: string;
  /** Cifra i dati. Va chiamata solo dopo che l'utente ha salvato la chiave di recupero. */
  commit: () => Promise<void>;
}

/**
 * Prepara la cifratura senza toccare i dati. Genera la chiave dei dati e la chiave di recupero.
 * Nulla cambia finché non si chiama `commit`.
 */
export async function prepareVault(pin: string): Promise<PreparedVault> {
  if (!vaultSupported()) throw new Error('VAULT_UNSUPPORTED');
  const raw = random(32);
  const recoveryCode = generateRecoveryCode();

  const pinSalt = random(16);
  const recSalt = random(16);
  const [pinKek, recKek] = await Promise.all([
    deriveKek(pin, pinSalt, PIN_ITERATIONS),
    deriveKek(normalizeRecoveryCode(recoveryCode), recSalt, RECOVERY_ITERATIONS),
  ]);
  const meta: Meta = {
    v: 1,
    pinSalt: toBase64(pinSalt),
    pinIter: PIN_ITERATIONS,
    pinWrap: await wrap(pinKek, raw),
    recSalt: toBase64(recSalt),
    recIter: RECOVERY_ITERATIONS,
    recWrap: await wrap(recKek, raw),
  };

  const commit = async () => {
    await flushPrivateWrites();
    await useDek(raw);

    // 1) Si leggono i valori in chiaro e si cifrano, controllando che si riaprano uguali
    const plain: Record<string, string> = {};
    const envelopes: Record<string, string> = {};
    for (const key of VAULT_KEYS) {
      const value = localStorage.getItem(key);
      if (value === null || isEnvelope(value)) continue;
      const envelope = await encryptValue(key, value);
      if ((await decryptValue(key, envelope)) !== value) throw new Error('VAULT_VERIFY');
      plain[key] = value;
      envelopes[key] = envelope;
    }

    // 2) Prima la busta con la chiave, poi i dati: un valore in chiaro si legge comunque,
    //    uno cifrato senza busta no.
    if (!safeSetItem(META_KEY, JSON.stringify(meta))) {
      lockVaultMemory();
      throw new Error('VAULT_STORAGE');
    }

    // 3) I dati. Se qualcosa non entra (spazio), si rimette com'era.
    const written: string[] = [];
    try {
      for (const key of Object.keys(envelopes)) {
        if (!safeSetItem(key, envelopes[key])) throw new Error('VAULT_STORAGE');
        written.push(key);
      }
    } catch (error) {
      written.forEach((key) => localStorage.setItem(key, plain[key]));
      localStorage.removeItem(META_KEY);
      lockVaultMemory();
      throw error;
    }
  };

  return { recoveryCode, commit };
}

/** Richiude la chiave dei dati con un nuovo PIN. Serve la chiave in memoria. */
export async function rewrapVaultPin(newPin: string): Promise<void> {
  const meta = readMeta();
  if (!meta || !dekBytes) throw new Error('VAULT_LOCKED');
  const salt = random(16);
  const kek = await deriveKek(newPin, salt, PIN_ITERATIONS);
  const next: Meta = { ...meta, pinSalt: toBase64(salt), pinIter: PIN_ITERATIONS, pinWrap: await wrap(kek, dekBytes) };
  if (!safeSetItem(META_KEY, JSON.stringify(next))) throw new Error('VAULT_STORAGE');
}

/** Genera una nuova chiave di recupero e invalida la vecchia. Serve la chiave in memoria. */
export async function regenerateRecoveryCode(): Promise<string> {
  const meta = readMeta();
  if (!meta || !dekBytes) throw new Error('VAULT_LOCKED');
  const code = generateRecoveryCode();
  const salt = random(16);
  const kek = await deriveKek(normalizeRecoveryCode(code), salt, RECOVERY_ITERATIONS);
  const next: Meta = { ...meta, recSalt: toBase64(salt), recIter: RECOVERY_ITERATIONS, recWrap: await wrap(kek, dekBytes) };
  if (!safeSetItem(META_KEY, JSON.stringify(next))) throw new Error('VAULT_STORAGE');
  return code;
}

/** Spegne la cifratura: i dati tornano in chiaro. Serve la chiave in memoria. */
export async function disableVault(): Promise<void> {
  if (!dekKey) throw new Error('VAULT_LOCKED');
  await flushPrivateWrites();

  const restored: Record<string, string> = {};
  for (const key of VAULT_KEYS) {
    const value = localStorage.getItem(key);
    if (isEnvelope(value)) restored[key] = await decryptValue(key, value);
  }
  // I valori in chiaro si scrivono prima di togliere la busta: in ogni momento si legge tutto.
  // Se manca lo spazio ci si ferma qui: quelli già riscritti restano leggibili e la cifratura resta attiva.
  for (const key of Object.keys(restored)) {
    if (!safeSetItem(key, restored[key])) throw new Error('VAULT_STORAGE');
  }
  localStorage.removeItem(META_KEY);
  lockVaultMemory();
}
