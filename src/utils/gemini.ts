import { readPrivate, writePrivate, removePrivate } from './vault';

/**
 * Gli Echi del Cuore parlano con Gemini usando la chiave di chi usa l'app, incollata nelle
 * Impostazioni. La chiave sta solo su questo dispositivo (cifrata con il resto se la cifratura è
 * attiva) e le richieste vanno dal telefono direttamente a Google, senza passare da nessun
 * servizio dell'app. La chiave viaggia nell'intestazione, mai nell'indirizzo.
 */

const KEY_STORAGE = 'gemini_api_key';
const MODEL_STORAGE = 'gemini_model';

export const DEFAULT_GEMINI_MODEL = 'gemini-3-flash-preview';
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

const MAX_NAME = 80;
const MAX_MESSAGE = 2000;
const MAX_CONTEXT = 12000;
const TIMEOUT_MS = 30_000;

export type GeminiErrorKind = 'no-key' | 'invalid-key' | 'quota' | 'model' | 'blocked' | 'network' | 'other';

/** Errore con un tipo, così chi lo riceve sceglie il messaggio e l'azione giusti. */
export class GeminiError extends Error {
  kind: GeminiErrorKind;

  constructor(kind: GeminiErrorKind, message: string = kind) {
    super(message);
    this.name = 'GeminiError';
    this.kind = kind;
  }
}

/** C'è una chiave salvata? Lettura veloce, senza decifrare: serve per scritte e avvisi. */
export function hasGeminiKey(): boolean {
  try {
    return localStorage.getItem(KEY_STORAGE) !== null;
  } catch {
    return false;
  }
}

/** La chiave salvata, oppure null se manca (o se i dati cifrati sono ancora chiusi). */
export async function loadGeminiKey(): Promise<string | null> {
  const result = await readPrivate<string>(KEY_STORAGE);
  if (!result.ok) return null;
  return typeof result.value === 'string' && result.value ? result.value : null;
}

export async function saveGeminiKey(key: string): Promise<boolean> {
  return writePrivate(KEY_STORAGE, key.trim());
}

export async function removeGeminiKey(): Promise<void> {
  await removePrivate(KEY_STORAGE);
}

/** La chiave con la parte centrale nascosta, per mostrarla senza regalarla a chi guarda lo schermo. */
export function maskKey(key: string): string {
  if (key.length <= 10) return '••••••••';
  return `${key.slice(0, 4)}••••••••${key.slice(-4)}`;
}

export function getGeminiModel(): string {
  try {
    return localStorage.getItem(MODEL_STORAGE)?.trim() || DEFAULT_GEMINI_MODEL;
  } catch {
    return DEFAULT_GEMINI_MODEL;
  }
}

export function setGeminiModel(model: string): void {
  const value = model.trim();
  try {
    if (!value || value === DEFAULT_GEMINI_MODEL) localStorage.removeItem(MODEL_STORAGE);
    else localStorage.setItem(MODEL_STORAGE, value);
  } catch {
    /* spazio esaurito: resta il modello predefinito */
  }
}

/** Il nome di un modello va dentro un indirizzo: si accettano solo i caratteri che usa Google. */
export function isValidModelName(model: string): boolean {
  return /^[A-Za-z0-9._-]{1,80}$/.test(model.trim());
}

function errorFromStatus(status: number, body: string): GeminiError {
  const text = body.toLowerCase();
  if (status === 429) return new GeminiError('quota');
  if (status === 404) return new GeminiError('model');
  if (status === 400 && (text.includes('api key') || text.includes('api_key'))) return new GeminiError('invalid-key');
  if (status === 401 || status === 403) return new GeminiError('invalid-key');
  return new GeminiError('other', `Gemini ha risposto con errore ${status}`);
}

async function request(path: string, key: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: controller.signal,
    });
  } catch {
    throw new GeminiError('network');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Controlla che la chiave e il modello funzionino, senza consumare nulla: chiede a Google i dati
 * del modello, che non costa token.
 */
export async function testGeminiKey(key: string, model: string): Promise<void> {
  const response = await request(`/models/${encodeURIComponent(model)}`, key.trim(), { method: 'GET' });
  if (response.ok) return;
  throw errorFromStatus(response.status, await response.text().catch(() => ''));
}

export interface EchoRequest {
  /** Nome della persona da imitare. */
  name: string;
  /** Esempi dei suoi messaggi reali (stile, emoji, tono). */
  context: string;
  /** Messaggio appena scritto dall'utente. */
  message: string;
}

/** La risposta dell'eco, scritta da Gemini con la chiave salvata nelle Impostazioni. */
export async function askEcho({ name, context, message }: EchoRequest): Promise<string> {
  const key = await loadGeminiKey();
  if (!key) throw new GeminiError('no-key');

  const person = name.trim().slice(0, MAX_NAME);
  const examples = context.trim().slice(-MAX_CONTEXT); // del contesto restano i messaggi più recenti
  const userMessage = message.trim().slice(0, MAX_MESSAGE);

  const prompt = `Sei un'intelligenza artificiale che deve imitare lo stile di scrittura di una persona chiamata ${person}.
Ecco alcuni esempi dei suoi messaggi reali per capire il suo stile (emoji, lunghezza, tono, parole tipiche):
---
${examples}
---
Regole:
1. Rispondi in modo breve e naturale, come in una chat WhatsApp.
2. Usa lo stesso tono (formale, informale, dolce, distaccato) degli esempi.
3. Usa le emoji se la persona le usava.
4. Non dire mai che sei un'IA. Sii ${person}.

Messaggio dell'utente: ${userMessage}`;

  const response = await request(`/models/${encodeURIComponent(getGeminiModel())}:generateContent`, key, {
    method: 'POST',
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.8, topP: 0.95, maxOutputTokens: 512 },
    }),
  });

  if (!response.ok) {
    // Si guarda solo l'esito: il testo dell'utente non va mai nei log
    throw errorFromStatus(response.status, await response.text().catch(() => ''));
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
    promptFeedback?: { blockReason?: string };
  };
  const text = data.candidates?.[0]?.content?.parts?.map(part => part.text ?? '').join('').trim();
  if (!text) {
    if (data.promptFeedback?.blockReason) throw new GeminiError('blocked');
    return '...';
  }
  return text;
}

/** Il messaggio da mostrare all'utente per ogni tipo di errore. */
export function geminiErrorMessage(error: unknown): { title: string; description: string } {
  const kind = error instanceof GeminiError ? error.kind : 'other';
  switch (kind) {
    case 'no-key':
      return { title: 'Manca la chiave di Gemini', description: 'Aggiungila nelle Impostazioni, alla voce Echi del Cuore.' };
    case 'invalid-key':
      return { title: 'La chiave non funziona', description: 'Google non la accetta. Controlla di averla copiata per intero, o creane una nuova.' };
    case 'quota':
      return { title: 'Limite di Google raggiunto', description: 'La tua chiave ha finito le richieste consentite per ora. Riprova tra poco.' };
    case 'model':
      return { title: 'Modello non trovato', description: 'Il modello scelto non esiste per la tua chiave. Puoi cambiarlo o ripristinarlo nelle Impostazioni.' };
    case 'blocked':
      return { title: 'Risposta bloccata da Google', description: 'Google non ha risposto a quel messaggio. Prova a scriverlo in modo diverso.' };
    case 'network':
      return { title: 'Nessuna connessione', description: 'Non riesco a raggiungere Google. Controlla la rete e riprova.' };
    default:
      return { title: 'Errore di comunicazione', description: "Non è stato possibile ricevere una risposta dall'eco. Riprova tra poco." };
  }
}
