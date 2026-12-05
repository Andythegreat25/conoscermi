import type { Mood } from '../types';

/**
 * Le frasi dell'app, in un posto solo: la Home, la pagina Motivazioni e la conferma dopo un
 * check-in pescano tutte da qui. Sono scritte per l'app e funzionano anche offline.
 * Il linguaggio è volutamente neutro, così vale per chiunque le legga.
 */

export interface Quote {
  id: string;
  text: string;
  category: string;
}

/** Una frase scritta da chi usa l'app. */
export interface CustomQuote {
  id: string;
  text: string;
}

/** Nome della categoria che raccoglie le frasi personali. */
export const CUSTOM_CATEGORY = 'Le mie';

export const CATEGORIES = [
  'Pace interiore',
  'Forza',
  'Pazienza',
  'Coraggio',
  'Consapevolezza',
  'Speranza',
  'Amore proprio',
  'Crescita',
] as const;

export const QUOTES_BY_CATEGORY: Record<string, string[]> = {
  'Pace interiore': [
    "Non devi risolvere tutto stasera. Respira e lascia che il resto aspetti domani.",
    "Il silenzio dopo una giornata piena fa bene, anche quando sembra di non fare niente.",
    "Quando la testa corre, rallenta il respiro. Il resto di solito lo segue.",
    "Un posto tranquillo dentro di te esiste già. Spesso bastano cinque minuti fermi per ritrovarlo.",
    "Spegni lo schermo, apri una finestra e resta un momento con quello che senti.",
    "Fermati un attimo e respira. Il resto può aspettare cinque minuti.",
    "Una cosa alla volta. Quella che hai davanti adesso è già abbastanza.",
    "Prima di rispondere a quel messaggio, fai tre respiri lunghi. Il messaggio aspetta.",
    "La calma si allena come un muscolo: un po' ogni giorno, senza forzare.",
    "Cinque minuti seduti senza telefono sono già un modo di prenderti cura di te.",
  ],
  'Forza': [
    "Hai già superato giorni che sembravano troppo lunghi. Anche questo passerà.",
    "A volte la forza di oggi è alzarsi, lavarsi la faccia e provarci. Può bastare.",
    "Chiedere aiuto richiede più forza che stringere i denti da soli.",
    "Ogni volta che hai ricominciato, hai trovato più risorse di quante ne credevi.",
    "Fermarsi a riposare fa parte del cammino quanto camminare.",
    "Quello che hai superato finora ti ha portato fin qui, e sei ancora in piedi.",
    "Non devi essere sempre forte. Basta esserlo abbastanza per il prossimo passo.",
    "Se oggi è stata dura, il fatto che tu sia qui a leggere conta.",
    "Chiedere scusa, ricominciare, dire di no: sono tutti modi di essere forti.",
    "La stanchezza dice che hai dato molto, e il riposo è quello che ti spetta.",
  ],
  'Pazienza': [
    "Le cose che contano crescono piano. Una radice non si vede finché non regge un albero.",
    "Oggi basta un passo piccolo. Quelli grandi arrivano dopo, quando hai ripreso fiato.",
    "Una ferita ha bisogno dei suoi tempi, e i tuoi sono quelli giusti per te.",
    "Se oggi non è successo niente di visibile, qualcosa dentro è cambiato lo stesso.",
    "Aspettare con calma è una scelta, e spesso la più saggia.",
    "Il tuo percorso ha i suoi tempi. Seguili senza fretta.",
    "Sii paziente con te: stai imparando mentre vivi.",
    "Anche i giorni lenti fanno parte dei progressi.",
    "Un giorno storto non cancella una settimana buona.",
    "Non c'è una scadenza per stare meglio. C'è solo il tuo ritmo.",
  ],
  'Coraggio': [
    "Il coraggio si presenta spesso come un piccolo sì detto con la voce che trema.",
    "Puoi avere paura e fare comunque la cosa giusta per te.",
    "Ogni volta che racconti come stai davvero, apri una porta che prima era chiusa.",
    "Provare e sbagliare insegna più che restare fermi a immaginare come andrà.",
    "Dire «ho bisogno di una pausa» è già un atto di coraggio.",
    "Il primo passo conta più della direzione perfetta. Quella si aggiusta strada facendo.",
    "Dire di no a qualcosa può essere il sì più importante della giornata.",
    "Chi ti sembra sicuro di sé ha avuto paura prima di te e ha fatto lo stesso.",
    "Raccontare una cosa difficile a voce alta ne toglie metà del peso.",
    "Ricominciare da dove sei, senza aspettare il momento perfetto, richiede coraggio.",
  ],
  'Consapevolezza': [
    "Prima di reagire, chiediti cosa stai sentendo. Dare un nome a un'emozione la rende più leggera.",
    "Guarda il cielo per un minuto intero. Il resto della lista può aspettare.",
    "I pensieri passano come nuvole. Puoi osservarli senza seguirli.",
    "Scrivere quello che provi mostra cose che nella testa restavano confuse.",
    "Senti i piedi a terra. È il modo più semplice per tornare qui.",
    "Ascolta come stai davvero, poi scegli la cosa più gentile che puoi fare.",
    "Un grazie detto a fine giornata cambia il modo in cui la ricordi.",
    "Cosa ti serve adesso? È una domanda semplice, e spesso ha una risposta semplice.",
    "Le emozioni sono messaggi. Ascoltale prima di decidere cosa farne.",
    "Il corpo spesso sa prima di te come stai. Vale la pena ascoltarlo.",
  ],
  'Speranza': [
    "Le giornate storte finiscono. Domani si riparte da un foglio pulito.",
    "Dopo la notte più lunga, il mattino arriva lo stesso.",
    "Quello che oggi pesa potresti ricordarlo, tra un anno, come il giorno in cui hai cambiato rotta.",
    "Qualche buona notizia è già in cammino, anche se ancora non la vedi.",
    "Un giorno ripenserai a questo periodo sapendo di aver tenuto duro.",
    "Oggi puoi ricominciare, anche da una cosa sola.",
    "Quello che oggi sembra un muro, domani potrebbe diventare una porta.",
    "Una piccola luce basta per vedere il prossimo passo.",
    "Le stagioni cambiano, e anche quella che stai attraversando passerà.",
    "Se stai leggendo queste righe, hai già attraversato giorni più difficili di oggi.",
  ],
  'Amore proprio': [
    "Parlati come parleresti a un amico che sta passando per lo stesso momento.",
    "Meriti gentilezza anche nei giorni in cui non hai concluso niente.",
    "Prenderti cura di te è un compito vero, e puoi metterlo in agenda.",
    "Puoi volerti bene anche mentre stai ancora cambiando.",
    "Oggi hai fatto quello che potevi, e per oggi è abbastanza.",
    "Prenderti cura di te è un lavoro che si fa ogni giorno, in piccolo.",
    "Il modo in cui ti parli diventa la voce che ti accompagna. Scegli parole gentili.",
    "Riposare non è tempo perso: serve a tornare con più energia.",
    "Puoi dire di no senza spiegare troppo.",
    "Festeggia anche le cose piccole, come un pasto cucinato o una telefonata fatta.",
  ],
  'Crescita': [
    "Ogni pagina che scrivi nel diario è un punto di partenza per capirti meglio.",
    "Crescere somiglia a salire una scala a chiocciola: ripassi dagli stessi punti, ma più in alto.",
    "Gli errori di oggi sono appunti per la versione di te che arriverà domani.",
    "Un giorno in più di costanza vale più di uno slancio grande che dura una settimana.",
    "Cambiare un'abitudine alla volta funziona meglio che cambiare tutto insieme.",
    "Un passo piccolo oggi vale più di un piano perfetto rimandato.",
    "Chiederti cosa è andato bene, oltre a cosa è andato storto, cambia lo sguardo su una giornata.",
    "Imparare qualcosa di nuovo, anche di piccolo, ricorda che sei ancora in movimento.",
    "Rileggere vecchie pagine del diario mostra quanta strada hai già fatto.",
    "Un obiettivo piccolo e concreto vince su uno grande e vago.",
  ],
};

/**
 * Gli id sono `q-<posizione della categoria × 10 + posizione nella categoria + 1>`: quelli delle
 * prime cinque frasi di ogni categoria non sono cambiati, quindi i preferiti salvati restano validi.
 */
export const QUOTES: Quote[] = Object.entries(QUOTES_BY_CATEGORY).flatMap(
  ([category, texts], categoryIndex) =>
    texts.map((text, i) => ({ id: `q-${categoryIndex * 10 + i + 1}`, text, category })),
);

// ── Frase del giorno ──────────────────────────────────────────────────────────

const DAY_MS = 86_400_000;

/** Numero del giorno di calendario (locale), uguale per tutto il giorno e +1 al giorno dopo. */
function dayNumber(now: Date): number {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS);
}

/**
 * La frase di oggi. Si avanza di 37 posti al giorno (37 e 80 non hanno divisori in comune),
 * così passano tutte le frasi prima di ripetersi e due giorni di fila non cadono nella stessa
 * categoria.
 */
export function quoteOfTheDay(now: Date = new Date()): Quote {
  return QUOTES[(dayNumber(now) * 37) % QUOTES.length];
}

/** Altre frasi per oggi, dopo quella del giorno, nello stesso ordine per tutto il giorno. */
export function moreQuotesForToday(count: number, now: Date = new Date()): Quote[] {
  const start = dayNumber(now) * 37;
  return Array.from({ length: count }, (_, i) => QUOTES[(start + (i + 1) * 13) % QUOTES.length]);
}

// ── Una frase dopo il check-in ────────────────────────────────────────────────

const CATEGORIES_FOR_MOOD: Record<Mood, string[]> = {
  Difficile: ['Forza', 'Pazienza', 'Speranza'],
  Arrabbiato: ['Pace interiore', 'Consapevolezza'],
  Neutro: ['Consapevolezza', 'Crescita'],
  Meglio: ['Crescita', 'Coraggio'],
  Forte: ['Crescita', 'Amore proprio'],
};

/** Una frase adatta all'umore appena scelto. Cambia a ogni chiamata. */
export function quoteForMood(mood: Mood): Quote {
  const wanted = new Set(CATEGORIES_FOR_MOOD[mood]);
  const pool = QUOTES.filter((q) => wanted.has(q.category));
  return pool[Math.floor(Math.random() * pool.length)];
}

// ── Preferiti e frasi personali ───────────────────────────────────────────────

const FAVORITES_KEY = 'favorite_quotes';
const CUSTOM_KEY = 'custom_quotes';
export const CUSTOM_QUOTE_MAX_LENGTH = 280;
const CUSTOM_QUOTE_LIMIT = 100;

function readList(key: string): unknown[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isCustomQuote(value: unknown): value is CustomQuote {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && v.id.startsWith('c-') && typeof v.text === 'string' && v.text.trim() !== '';
}

export function getCustomQuotes(): CustomQuote[] {
  return readList(CUSTOM_KEY).filter(isCustomQuote);
}

export function saveCustomQuotes(list: CustomQuote[]): void {
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
}

/** Aggiunge una frase personale in testa. Restituisce la lista aggiornata, o null se il testo è vuoto. */
export function addCustomQuote(text: string): CustomQuote[] | null {
  const clean = text.trim().slice(0, CUSTOM_QUOTE_MAX_LENGTH);
  if (!clean) return null;
  const id = `c-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const next = [{ id, text: clean }, ...getCustomQuotes()].slice(0, CUSTOM_QUOTE_LIMIT);
  saveCustomQuotes(next);
  return next;
}

/** Ids delle frasi preferite che esistono ancora (dell'archivio o personali). */
export function getFavorites(): string[] {
  const valid = new Set<string>([...QUOTES.map((q) => q.id), ...getCustomQuotes().map((q) => q.id)]);
  return readList(FAVORITES_KEY).filter((id): id is string => typeof id === 'string' && valid.has(id));
}

export function saveFavorites(ids: string[]): void {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
}

// ── Backup ────────────────────────────────────────────────────────────────────

export interface QuoteBackup {
  favorites: string[];
  customQuotes: CustomQuote[];
}

export function exportQuoteData(): QuoteBackup {
  return { favorites: getFavorites(), customQuotes: getCustomQuotes() };
}

/**
 * Rimette nell'app i preferiti e le frasi personali di un backup, unendoli a quelli presenti.
 * Restituisce quante frasi o preferiti nuovi sono stati aggiunti.
 */
export function importQuoteData(raw: unknown): number {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return 0;
  const data = raw as Record<string, unknown>;

  const currentCustom = getCustomQuotes();
  const known = new Set(currentCustom.map((q) => q.id));
  const incomingCustom = (Array.isArray(data.customQuotes) ? data.customQuotes : [])
    .filter(isCustomQuote)
    .filter((q) => !known.has(q.id))
    .map((q) => ({ id: q.id, text: q.text.trim().slice(0, CUSTOM_QUOTE_MAX_LENGTH) }));
  if (incomingCustom.length > 0) {
    saveCustomQuotes([...currentCustom, ...incomingCustom].slice(0, CUSTOM_QUOTE_LIMIT));
  }

  const validIds = new Set<string>([...QUOTES.map((q) => q.id), ...getCustomQuotes().map((q) => q.id)]);
  const currentFavs = getFavorites();
  const haveFav = new Set(currentFavs);
  const incomingFavs = (Array.isArray(data.favorites) ? data.favorites : []).filter(
    (id): id is string => typeof id === 'string' && validIds.has(id) && !haveFav.has(id),
  );
  if (incomingFavs.length > 0) saveFavorites([...currentFavs, ...incomingFavs]);

  return incomingCustom.length + incomingFavs.length;
}
