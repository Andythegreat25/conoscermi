import {
  buildPushPayload,
  type PushSubscription,
  type VapidKeys,
} from '@block65/webcrypto-web-push';
import { createRemoteJWKSet, jwtVerify } from 'jose';

interface Env {
  DB: D1Database;
  ENVIRONMENT: string;
  FIREBASE_PROJECT_ID: string;
  ALLOWED_ORIGINS: string;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
}

interface StoredSubscription {
  id: string;
  uid: string;
  client_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  timezone: string;
  morning_enabled: number;
  morning_hour: number;
  evening_enabled: number;
  evening_hour: number;
  last_checkin_date: string | null;
  last_evening_note_date: string | null;
  sent_morning_date: string | null;
  sent_evening_date: string | null;
}

interface LocalClock {
  date: string;
  hour: number;
}

const firebaseKeys = createRemoteJWKSet(new URL(
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
));

function allowedOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;
  return env.ALLOWED_ORIGINS.split(',').map(value => value.trim()).includes(origin) ? origin : null;
}

function corsHeaders(origin: string | null): HeadersInit {
  return origin ? {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  } : {};
}

function response(body: unknown, status: number, origin: string | null): Response {
  return Response.json(body, { status, headers: corsHeaders(origin) });
}

async function authenticate(request: Request, env: Env): Promise<string> {
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) throw new Error('UNAUTHENTICATED');

  const token = authorization.slice('Bearer '.length);
  try {
    const { payload } = await jwtVerify(token, firebaseKeys, {
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
      algorithms: ['RS256'],
    });
    if (!payload.sub) throw new Error('UNAUTHENTICATED');
    return payload.sub;
  } catch {
    throw new Error('UNAUTHENTICATED');
  }
}

function readClientId(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-f0-9-]{36}$/i.test(value)) throw new Error('INVALID_CLIENT');
  return value;
}

function readHour(value: unknown, fallback: number): number {
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 23
    ? Number(value)
    : fallback;
}

function readTimezone(value: unknown): string {
  const timezone = typeof value === 'string' && value.length <= 100 ? value : 'Europe/Rome';
  new Intl.DateTimeFormat('en', { timeZone: timezone }).format();
  return timezone;
}

/** Massimo di dispositivi collegati allo stesso accesso anonimo. */
const MAX_DEVICES_PER_USER = 5;
/** Promemoria spediti al massimo in una singola esecuzione, per restare nei limiti di Cloudflare. */
const MAX_SENDS_PER_RUN = 200;
/** Quante ore dopo l'orario scelto un promemoria può ancora partire (recupera i ritardi e gli avanzi). */
const CATCH_UP_HOURS = 2;
/** Notifiche spedite in parallelo. */
const SEND_BATCH = 10;
/** Righe senza attività da più di tanto vengono cancellate. */
const STALE_DAYS = 180;
const STALE_DISABLED_DAYS = 30;
const DAY_MS = 86_400_000;

/** I soli servizi push dei browser: il Worker non deve spedire a indirizzi qualsiasi. */
const PUSH_HOSTS = [
  'fcm.googleapis.com',
  'push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
];

function isPushHost(endpoint: string): boolean {
  let host: string;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
    host = url.hostname.toLowerCase();
  } catch {
    return false;
  }
  return PUSH_HOSTS.some(allowed => host === allowed || host.endsWith(`.${allowed}`));
}

function readSubscription(value: unknown): PushSubscription {
  const candidate = value as Partial<PushSubscription> | null;
  if (
    !candidate ||
    typeof candidate.endpoint !== 'string' ||
    candidate.endpoint.length > 2048 ||
    !isPushHost(candidate.endpoint) ||
    !candidate.keys ||
    typeof candidate.keys.p256dh !== 'string' ||
    typeof candidate.keys.auth !== 'string' ||
    candidate.keys.p256dh.length > 512 ||
    candidate.keys.auth.length > 256
  ) throw new Error('INVALID_SUBSCRIPTION');

  return {
    endpoint: candidate.endpoint,
    expirationTime: candidate.expirationTime ?? null,
    keys: { p256dh: candidate.keys.p256dh, auth: candidate.keys.auth },
  };
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) throw new Error('INVALID_JSON');
  return request.json() as Promise<Record<string, unknown>>;
}

async function savePreferences(request: Request, env: Env, origin: string): Promise<Response> {
  const uid = await authenticate(request, env);
  const data = await readJson(request);
  const clientId = readClientId(data.clientId);
  const subscription = readSubscription(data.subscription);
  const id = `${uid}:${clientId}`;

  // Controllo del tetto e scrittura in una sola istruzione, così due richieste parallele non lo
  // superano: la riga entra solo se gli altri dispositivi dello stesso utente sono meno del massimo.
  // Aggiornare un dispositivo già registrato resta sempre possibile.
  const result = await env.DB.prepare(`
    INSERT INTO push_subscriptions (
      id, uid, client_id, endpoint, p256dh, auth, timezone,
      morning_enabled, morning_hour, evening_enabled, evening_hour, updated_at
    ) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM push_subscriptions WHERE uid = ? AND id != ?) < ?
    ON CONFLICT(id) DO UPDATE SET
      endpoint = excluded.endpoint,
      p256dh = excluded.p256dh,
      auth = excluded.auth,
      timezone = excluded.timezone,
      morning_enabled = excluded.morning_enabled,
      morning_hour = excluded.morning_hour,
      evening_enabled = excluded.evening_enabled,
      evening_hour = excluded.evening_hour,
      updated_at = excluded.updated_at
  `).bind(
    id,
    uid,
    clientId,
    subscription.endpoint,
    subscription.keys.p256dh,
    subscription.keys.auth,
    readTimezone(data.timezone),
    data.morningEnabled === true ? 1 : 0,
    readHour(data.morningHour, 9),
    data.eveningEnabled === true ? 1 : 0,
    readHour(data.eveningHour, 21),
    Date.now(),
    uid,
    id,
    MAX_DEVICES_PER_USER,
  ).run();
  if ((result.meta.changes ?? 0) === 0) throw new Error('LIMIT_DEVICES');

  return response({ ok: true }, 200, origin);
}

async function recordActivity(request: Request, env: Env, origin: string): Promise<Response> {
  const uid = await authenticate(request, env);
  const data = await readJson(request);
  const clientId = readClientId(data.clientId);
  const type = data.type;
  const date = data.date;
  if ((type !== 'checkin' && type !== 'evening-note') || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('INVALID_ACTIVITY');
  }

  const column = type === 'checkin' ? 'last_checkin_date' : 'last_evening_note_date';
  await env.DB.prepare(`UPDATE push_subscriptions SET ${column} = ?, updated_at = ? WHERE id = ? AND uid = ?`)
    .bind(date, Date.now(), `${uid}:${clientId}`, uid)
    .run();

  return response({ ok: true }, 200, origin);
}

/** Elimina dal server l'abbonamento di questo dispositivo (usato da "Cancella tutto" nell'app). */
async function removeSubscription(request: Request, env: Env, origin: string): Promise<Response> {
  const uid = await authenticate(request, env);
  const data = await readJson(request);
  const clientId = readClientId(data.clientId);

  await env.DB.prepare('DELETE FROM push_subscriptions WHERE id = ? AND uid = ?')
    .bind(`${uid}:${clientId}`, uid)
    .run();

  return response({ ok: true }, 200, origin);
}

function localClock(timestamp: number, timezone: string): LocalClock {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(timestamp));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value || '';
  return { date: `${part('year')}-${part('month')}-${part('day')}`, hour: Number(part('hour')) };
}

async function claimReminder(env: Env, device: StoredSubscription, kind: 'morning' | 'evening', date: string): Promise<boolean> {
  const column = kind === 'morning' ? 'sent_morning_date' : 'sent_evening_date';
  const result = await env.DB.prepare(
    `UPDATE push_subscriptions SET ${column} = ? WHERE id = ? AND (${column} IS NULL OR ${column} != ?)`,
  ).bind(date, device.id, date).run();
  return (result.meta.changes ?? 0) === 1;
}

async function releaseClaim(env: Env, id: string, kind: 'morning' | 'evening', date: string): Promise<void> {
  const column = kind === 'morning' ? 'sent_morning_date' : 'sent_evening_date';
  await env.DB.prepare(`UPDATE push_subscriptions SET ${column} = NULL WHERE id = ? AND ${column} = ?`)
    .bind(id, date).run();
}

async function sendReminder(env: Env, device: StoredSubscription, kind: 'morning' | 'evening'): Promise<Response> {
  const notification = kind === 'morning'
    ? {
        title: 'Conoscermi',
        body: 'Non hai ancora fatto il check-in oggi. Prenditi un momento per te. 🌱',
        tag: 'checkin-reminder',
        url: './#/checkin',
      }
    : {
        title: 'Conoscermi',
        body: 'Com’è andata oggi? Prenditi un momento per riflettere. 🌙',
        tag: 'evening-reminder',
        url: './',
      };
  const subscription: PushSubscription = {
    endpoint: device.endpoint,
    expirationTime: null,
    keys: { p256dh: device.p256dh, auth: device.auth },
  };
  const vapid: VapidKeys = {
    subject: env.VAPID_SUBJECT,
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
  };
  const payload = await buildPushPayload(
    { data: JSON.stringify(notification), options: { ttl: 60 * 60 } },
    subscription,
    vapid,
  );
  return fetch(subscription.endpoint, payload);
}

/** È il momento? Dall'ora scelta fino a CATCH_UP_HOURS dopo, nello stesso giorno locale. */
function isDue(enabled: number, wantedHour: number, currentHour: number): boolean {
  const late = currentHour - wantedHour;
  return enabled === 1 && late >= 0 && late <= CATCH_UP_HOURS;
}

async function deliver(env: Env, device: StoredSubscription, kind: 'morning' | 'evening', date: string): Promise<void> {
  if (!await claimReminder(env, device, kind, date)) return;

  try {
    const pushResponse = await sendReminder(env, device, kind);
    if (pushResponse.status === 404 || pushResponse.status === 410) {
      await env.DB.prepare('DELETE FROM push_subscriptions WHERE id = ?').bind(device.id).run();
    } else if (!pushResponse.ok) {
      // Si riprova solo se l'errore può passare (troppe richieste, guasto del servizio):
      // un rifiuto definitivo non deve ripresentarsi a ogni esecuzione e occupare il tetto
      const retry = pushResponse.status === 429 || pushResponse.status === 408 || pushResponse.status >= 500;
      if (retry) await releaseClaim(env, device.id, kind, date);
      console.error('Push provider rejected notification', pushResponse.status, retry ? '(si riprova)' : '(definitivo)');
    }
  } catch (error) {
    await releaseClaim(env, device.id, kind, date);
    console.error('Unable to send push notification', error);
  }
}

async function dispatchReminders(timestamp: number, env: Env): Promise<void> {
  const { results } = await env.DB.prepare(
    'SELECT * FROM push_subscriptions WHERE morning_enabled = 1 OR evening_enabled = 1',
  ).all<StoredSubscription>();

  const jobs: { device: StoredSubscription; kind: 'morning' | 'evening'; date: string }[] = [];
  for (const device of results) {
    const clock = localClock(timestamp, device.timezone || 'Europe/Rome');
    if (isDue(device.morning_enabled, device.morning_hour, clock.hour) && device.last_checkin_date !== clock.date && device.sent_morning_date !== clock.date) {
      jobs.push({ device, kind: 'morning', date: clock.date });
    }
    if (isDue(device.evening_enabled, device.evening_hour, clock.hour) && device.last_evening_note_date !== clock.date && device.sent_evening_date !== clock.date) {
      jobs.push({ device, kind: 'evening', date: clock.date });
    }
  }

  // Un promemoria a testa per ogni utente a ogni giro, così chi ha molti dispositivi non esaurisce
  // il tetto a scapito degli altri. Quelli oltre il tetto restano per la prossima ora: la finestra
  // di recupero li copre.
  const byUser = new Map<string, typeof jobs>();
  for (const job of jobs) byUser.set(job.device.uid, [...(byUser.get(job.device.uid) ?? []), job]);
  const fair: typeof jobs = [];
  for (let round = 0; fair.length < jobs.length; round++) {
    for (const list of byUser.values()) if (round < list.length) fair.push(list[round]);
  }
  const batch = fair.slice(0, MAX_SENDS_PER_RUN);
  if (jobs.length > batch.length) console.warn(`Promemoria rimandati: ${jobs.length - batch.length}`);
  for (let i = 0; i < batch.length; i += SEND_BATCH) {
    await Promise.all(batch.slice(i, i + SEND_BATCH).map(job => deliver(env, job.device, job.kind, job.date)));
  }
}

/** Una volta al giorno: via i dispositivi che non danno segni di vita da mesi. */
async function removeStale(timestamp: number, env: Env): Promise<void> {
  if (new Date(timestamp).getUTCHours() !== 3) return;
  await env.DB.prepare(
    'DELETE FROM push_subscriptions WHERE updated_at < ? OR (morning_enabled = 0 AND evening_enabled = 0 AND updated_at < ?)',
  ).bind(timestamp - STALE_DAYS * DAY_MS, timestamp - STALE_DISABLED_DAYS * DAY_MS).run();
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const origin = allowedOrigin(request, env);

    if (request.method === 'OPTIONS') {
      return origin ? new Response(null, { status: 204, headers: corsHeaders(origin) }) : new Response(null, { status: 403 });
    }
    if (url.pathname === '/health' && request.method === 'GET') return response({ ok: true }, 200, origin);
    if (url.pathname === '/config' && request.method === 'GET') return response({ publicKey: env.VAPID_PUBLIC_KEY }, 200, origin);
    if (!origin) return response({ error: 'Origin non autorizzata.' }, 403, null);

    try {
      if (url.pathname === '/preferences' && request.method === 'POST') return await savePreferences(request, env, origin);
      if (url.pathname === '/activity' && request.method === 'POST') return await recordActivity(request, env, origin);
      if (url.pathname === '/unsubscribe' && request.method === 'POST') return await removeSubscription(request, env, origin);
      return response({ error: 'Endpoint non trovato.' }, 404, origin);
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      if (code === 'UNAUTHENTICATED') {
        return response({ error: 'Autenticazione non valida.' }, 401, origin);
      }
      if (code === 'LIMIT_DEVICES') {
        return response({ error: `Puoi collegare al massimo ${MAX_DEVICES_PER_USER} dispositivi.` }, 429, origin);
      }
      if (code.startsWith('INVALID_') || error instanceof RangeError) return response({ error: 'Dati non validi.' }, 400, origin);
      console.error('Push API error', error);
      return response({ error: 'Errore interno.' }, 500, origin);
    }
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(dispatchReminders(controller.scheduledTime, env).then(() => removeStale(controller.scheduledTime, env)));
  },
} satisfies ExportedHandler<Env>;
