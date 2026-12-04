import type { DiaryEntry } from '../types';
import { checkinDays, dayNumber, weekOf } from './streak';
import { safeSetItem } from './storage';

/**
 * Obiettivo della settimana: quanti giorni (da lunedì a domenica) con un check-in.
 * Raggiungerlo dà un premio con una dedica, una sola volta per settimana.
 */

const GOAL_KEY = 'weekly_goal';
const AWARDED_KEY = 'goal_awarded_weeks';

export const GOAL_OPTIONS = [3, 4, 5, 6, 7] as const;
export const DEFAULT_GOAL = 5;

export function getWeeklyGoal(): number {
  const value = Number(localStorage.getItem(GOAL_KEY));
  return (GOAL_OPTIONS as readonly number[]).includes(value) ? value : DEFAULT_GOAL;
}

export function setWeeklyGoal(goal: number): void {
  safeSetItem(GOAL_KEY, String(goal));
}

export interface WeekProgress {
  goal: number;
  /** Giorni di questa settimana con almeno un check-in. */
  count: number;
  done: boolean;
  /** Lunedì-domenica: true se quel giorno c'è un check-in. */
  days: boolean[];
  /** Posizione di oggi nella settimana, 0 = lunedì. */
  todayIndex: number;
  /** Numero del lunedì della settimana, come identificativo. */
  weekStart: number;
}

export function weekProgress(entries: DiaryEntry[], now: Date = new Date(), goal: number = getWeeklyGoal()): WeekProgress {
  const withCheckin = new Set(checkinDays(entries));
  const today = dayNumber(now);
  const weekStart = weekOf(today);
  const days = Array.from({ length: 7 }, (_, i) => withCheckin.has(weekStart + i));
  const count = days.filter(Boolean).length;
  return { goal, count, done: count >= goal, days, todayIndex: today - weekStart, weekStart };
}

// ── Premi già dati ───────────────────────────────────────────────────────────

function readAwarded(): number[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(AWARDED_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((n): n is number => Number.isFinite(n)).sort((a, b) => a - b) : [];
  } catch {
    return [];
  }
}

/** Quante settimane con l'obiettivo raggiunto. */
export function awardedCount(): number {
  return readAwarded().length;
}

/** Il numero d'ordine del premio di quella settimana (1 = il primo), o null se non l'ha avuto. */
export function awardNumberFor(weekStart: number): number | null {
  const index = readAwarded().indexOf(weekStart);
  return index >= 0 ? index + 1 : null;
}

export interface Claim {
  /** Quanti premi in tutto, questo compreso. */
  number: number;
}

/**
 * Da chiamare dopo un salvataggio. Se questa settimana l'obiettivo è raggiunto e il premio non
 * è ancora stato dato, lo registra e lo restituisce. Altrimenti null.
 */
export function claimAward(entries: DiaryEntry[], now: Date = new Date()): Claim | null {
  const progress = weekProgress(entries, now);
  if (!progress.done) return null;
  const awarded = readAwarded();
  if (awarded.includes(progress.weekStart)) return null;
  const next = [...awarded, progress.weekStart].sort((a, b) => a - b);
  safeSetItem(AWARDED_KEY, JSON.stringify(next));
  return { number: next.indexOf(progress.weekStart) + 1 };
}

// ── Dediche ──────────────────────────────────────────────────────────────────

// Senza forme al maschile o al femminile: l'app non sa a chi parla
const SPECIAL: Record<number, string> = {
  1: 'È la prima settimana in cui raggiungi il tuo obiettivo. Ricordala: è la prova che ci riesci.',
  4: 'Quattro settimane raggiunte. Un mese di impegni mantenuti con te.',
  10: 'Dieci settimane. Ormai non è più uno sforzo: è parte di come ti tratti.',
  26: 'Sei mesi di settimane mantenute. Quello che hai costruito si vede, anche quando non te ne accorgi.',
  52: 'Un anno di settimane raggiunte. Per un anno hai deciso di dedicarti del tempo, ancora e ancora.',
};

const DEDICATIONS = [
  'Hai fatto quello che avevi deciso di fare, giorno dopo giorno. Non è poco: è così che si costruisce fiducia in sé.',
  'Una settimana in cui hai trovato il tempo di chiederti come stavi. Quel tempo era tuo, e l\'hai usato.',
  'Anche nei giorni più pieni hai trovato un momento per te. Con il tempo, questi momenti diventano un\'abitudine.',
  'Nessuno ti guardava e l\'hai fatto lo stesso. È la costanza più vera.',
  'Hai ascoltato quello che senti, anche quando non era comodo. Serve coraggio, e ne hai avuto.',
  'Questa settimana hai avuto cura di te con gesti piccoli. Sono quelli che reggono nel tempo.',
];

/** La dedica per il premio numero n. I traguardi tondi ne hanno una tutta loro. */
export function dedicationFor(n: number): string {
  return SPECIAL[n] ?? DEDICATIONS[(n - 2 + DEDICATIONS.length * 10) % DEDICATIONS.length];
}
