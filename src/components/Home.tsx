import { PenSquare, Heart, History, Moon, Wind, Download } from 'lucide-react';
import { DiaryEntry } from '../types';
import { useMemo } from 'react';
import { streakDetails, hasCheckedInToday } from '../utils/streak';
import { findTimeCapsule } from '../utils/insights';
import { WeekStrip } from './WeekStrip';
import { weekProgress } from '../utils/goal';

interface HomeProps {
  /** Apre subito la scrittura di un nuovo pensiero. */
  onWriteNote: () => void;
  /** Apre il Diario già posizionato su una voce precisa (usato dalla capsula del tempo). */
  onOpenDiaryEntry: (entryId: string) => void;
  onNavigateToCheckIn: () => void;
  onMotivationsClick: () => void;
  entries: DiaryEntry[];
  eveningReminderEnabled?: boolean;
  onOpenEveningNote?: () => void;
  todayEveningNote?: string;
  onOpenBreathing?: () => void;
  /** Se presente, la Home propone di fare un backup. daysSince è null se non ne hai mai fatto uno. */
  backupReminder?: { daysSince: number | null } | null;
  onOpenBackup?: () => void;
  onSnoozeBackup?: () => void;
}

export function Home({
  onWriteNote,
  onOpenDiaryEntry,
  onNavigateToCheckIn,
  onMotivationsClick,
  entries,
  eveningReminderEnabled,
  onOpenEveningNote,
  todayEveningNote,
  onOpenBreathing,
  backupReminder,
  onOpenBackup,
  onSnoozeBackup
}: HomeProps) {
  const quotes = [
    "Un passo piccolo oggi vale più di un piano perfetto rimandato.",
    "Il tuo percorso ha i suoi tempi. Seguili senza fretta.",
    "Sii paziente con te: stai imparando mentre vivi.",
    "Anche i giorni lenti fanno parte dei progressi.",
    "Prenderti cura di te è un lavoro che si fa ogni giorno, in piccolo.",
    "Ascolta come stai davvero, poi scegli la cosa più gentile che puoi fare.",
    "Oggi puoi ricominciare, anche da una cosa sola.",
    "Quello che hai superato finora ti ha portato fin qui, e sei ancora in piedi.",
    "Fermati un attimo e respira. Il resto può aspettare cinque minuti.",
    "Un grazie detto a fine giornata cambia il modo in cui la ricordi."
  ];

  const getDailyQuote = () => {
    const today = new Date();
    const index = (today.getFullYear() + today.getMonth() + today.getDate()) % quotes.length;
    return quotes[index];
  };

  const dailyQuote = getDailyQuote();

  // Capsula del tempo: un pensiero di un anno, tre mesi o un mese fa, con qualche giorno di margine
  const timeCapsuleEntry = useMemo(() => findTimeCapsule(entries), [entries]);

  const { streak, pausedYesterday } = streakDetails(entries);
  const checkedInToday = hasCheckedInToday(entries);
  const week = weekProgress(entries);
  const totalEntries = entries.length;

  // ── #12 Progress circle dinamico — scala al prossimo milestone ────────────
  function getProgressMilestone(s: number): number {
    if (s < 30)  return 30;
    if (s < 90)  return 90;
    if (s < 120) return 120;
    if (s < 180) return 180;
    if (s < 365) return 365;
    return s; // oltre 365: il cerchio rimane pieno (traguardo raggiunto)
  }
  const progressMax = getProgressMilestone(streak);
  const progressPercentage = Math.min(streak / progressMax, 1);
  // Anello compatto: raggio 34, circonferenza ≈ 213.6
  const RING_LENGTH = 213.6;
  const strokeDashoffset = RING_LENGTH * (1 - progressPercentage);

  // ── #2 Micro-label contestuale per lo streak ──────────────────────────────
  const streakLabel = (() => {
    if (streak === 0) return "Inizia oggi! 🌱";
    if (!checkedInToday) return pausedYesterday ? "ieri era la tua pausa: oggi si riparte" : "check-in per continuare!";
    if (streak === 1 && totalEntries <= 1) return "Primo giorno! 🌱";
    if (streak === 1 && totalEntries > 1) return "Ripartita oggi 💪";
    return "ce la stai facendo";
  })();

  const progressLabel = streak > 0 && progressMax !== streak
    ? `verso i ${progressMax} giorni`
    : streak >= 365
      ? "un anno di costanza 🏆"
      : "";

  // Una sola scheda in più per volta: il backup, che serve, ha la precedenza sulla capsula del tempo
  const showBackup = !!backupReminder && !!onOpenBackup;
  const showCapsule = !showBackup && !!timeCapsuleEntry;
  const showEvening = !!eveningReminderEnabled && !!onOpenEveningNote;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-5">
      {/* Oggi: giorni di fila e settimana in una scheda sola */}
      <section
        className={`rounded-lg p-4 space-y-4 ${week.done ? 'bg-secondary/10 border border-secondary/20' : 'bg-surface-container-low'}`}
        aria-label="Oggi"
      >
        <div className="flex items-center gap-5">
          <div className="relative w-20 h-20 shrink-0">
            <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle className="text-primary/15" cx="40" cy="40" fill="transparent" r="34" stroke="currentColor" strokeWidth="7"></circle>
              <circle
                className={`${checkedInToday ? 'text-primary' : 'text-on-surface-variant/40'} transition-all duration-1000 ease-out`}
                cx="40" cy="40" fill="transparent" r="34" stroke="currentColor"
                strokeDasharray={checkedInToday ? String(RING_LENGTH) : '8 5.35'}
                strokeDashoffset={checkedInToday ? strokeDashoffset : 0}
                strokeLinecap={checkedInToday ? 'round' : 'butt'} strokeWidth="7"
              ></circle>
            </svg>
            <span className={`absolute inset-0 flex items-center justify-center font-extrabold text-2xl tracking-tight ${checkedInToday ? 'text-primary' : 'text-on-surface-variant'}`}>
              {streak}
            </span>
          </div>
          <div className="min-w-0 space-y-0.5">
            <h2 className={`font-extrabold text-3xl tracking-tighter ${checkedInToday ? 'text-primary' : 'text-on-surface-variant'}`}>
              Giorno {streak}
            </h2>
            <p className="text-on-surface-variant font-medium text-sm">{streakLabel}</p>
            {progressLabel ? (
              <p className="text-[10px] text-primary/60 font-semibold uppercase tracking-wider">{progressLabel}</p>
            ) : null}
          </div>
        </div>
        <div className="border-t border-outline-variant/20 pt-4">
          <WeekStrip progress={week} />
        </div>
      </section>

      {/* Azioni principali */}
      <section className="flex gap-4">
        <button
          onClick={onWriteNote}
          className="flex-1 bg-gradient-to-br from-primary to-primary-soft text-on-primary h-14 rounded-full font-semibold text-sm shadow-sm active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <PenSquare size={20} />
          Scrivi nel diario
        </button>
        <button
          onClick={onNavigateToCheckIn}
          className="flex-1 bg-surface-container-highest text-primary h-14 rounded-full font-semibold text-sm active:scale-95 transition-transform flex items-center justify-center gap-2"
        >
          <Heart size={20} fill="currentColor" />
          Come mi sento?
        </button>
      </section>

      {/* Respira e nota serale: due riquadri sulla stessa riga */}
      {(onOpenBreathing || showEvening) && (
        <section className="grid grid-cols-2 gap-3">
          {onOpenBreathing && (
            <button
              type="button"
              onClick={onOpenBreathing}
              className={`${showEvening ? '' : 'col-span-2'} bg-surface-container-low rounded-lg p-4 flex flex-col items-start gap-2 active:scale-[0.98] transition-[transform,background-color] duration-200 hover:bg-surface-container-high text-left`}
            >
              <span className="w-9 h-9 rounded-full bg-tertiary-container/30 flex items-center justify-center text-tertiary">
                <Wind size={18} />
              </span>
              <span className="block">
                <span className="block text-sm font-bold text-on-surface">Respira</span>
                <span className="block text-xs text-on-surface-variant mt-0.5">Un momento di calma</span>
              </span>
            </button>
          )}
          {showEvening && (
            <button
              type="button"
              onClick={onOpenEveningNote}
              className={`${onOpenBreathing ? '' : 'col-span-2'} bg-surface-container-low rounded-lg p-4 flex flex-col items-start gap-2 active:scale-[0.98] transition-[transform,background-color] duration-200 hover:bg-surface-container-high text-left`}
            >
              <span className="w-9 h-9 rounded-full bg-tertiary-container/30 flex items-center justify-center text-tertiary">
                <Moon size={18} />
              </span>
              <span className="block min-w-0 w-full">
                <span className="block text-sm font-bold text-on-surface">Nota serale</span>
                {todayEveningNote ? (
                  <span className="private-text line-clamp-2 text-xs text-on-surface/80 mt-0.5 italic">"{todayEveningNote}"</span>
                ) : (
                  <span className="block text-xs text-on-surface-variant mt-0.5">Com'è andata oggi?</span>
                )}
              </span>
            </button>
          )}
        </section>
      )}

      {/* Una sola scheda in più: il promemoria di backup, oppure la capsula del tempo */}
      {showBackup && backupReminder && (
        <section className="bg-primary-container/20 border border-primary/10 rounded-lg p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Download size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-primary">Fai un backup</p>
              <p className="text-on-surface text-sm mt-0.5 leading-snug">
                {backupReminder.daysSince === null
                  ? 'I tuoi pensieri stanno solo su questo telefono e non hai ancora un backup.'
                  : `Non esporti i tuoi pensieri da ${backupReminder.daysSince} giorni. Se perdi il telefono, li perdi con lui.`}
              </p>
            </div>
          </div>
          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={onSnoozeBackup}
              className="min-h-[44px] px-5 rounded-full bg-surface-container-highest text-on-surface-variant font-semibold text-sm active:scale-95 transition-transform"
            >
              Più tardi
            </button>
            <button
              type="button"
              onClick={onOpenBackup}
              className="min-h-[44px] px-5 rounded-full bg-primary text-on-primary font-semibold text-sm active:scale-95 transition-transform"
            >
              Esporta ora
            </button>
          </div>
        </section>
      )}

      {showCapsule && timeCapsuleEntry && (
        <section className="animate-in zoom-in-95 duration-700">
          <div className="bg-gradient-to-br from-secondary-container/40 to-surface-container-high rounded-2xl p-5 border border-secondary/10 relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <History size={120} />
            </div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-secondary/10 flex items-center justify-center text-secondary">
                <History size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Capsula del Tempo</h3>
                <p className="text-[10px] text-on-surface-variant font-medium uppercase tracking-widest">
                  {timeCapsuleEntry.label} • {timeCapsuleEntry.entry.date}
                </p>
              </div>
            </div>
            <div className="bg-white/40 dark:bg-black/20 backdrop-blur-sm rounded-xl p-3 border border-white/20">
              <p className="private-text text-on-surface font-medium italic leading-relaxed line-clamp-3">
                "{timeCapsuleEntry.entry.note || "Nessuna nota scritta quel giorno."}"
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 bg-secondary/20 text-secondary rounded-full uppercase">
                  {timeCapsuleEntry.entry.mood}
                </span>
              </div>
            </div>
            <button
              onClick={() => onOpenDiaryEntry(timeCapsuleEntry.entry.id)}
              className="mt-2 w-full min-h-[44px] py-2 text-xs font-bold text-secondary uppercase tracking-widest hover:underline underline-offset-4"
            >
              Vedi nel diario →
            </button>
          </div>
        </section>
      )}

      {/* Frase del giorno: due righe, senza cornice. Un tocco apre le Motivazioni. */}
      <button
        type="button"
        onClick={onMotivationsClick}
        aria-label="Apri le motivazioni"
        className="w-full min-h-[44px] px-4 py-3 text-center active:scale-[0.98] transition-transform"
      >
        <span className="block text-on-surface-variant text-base leading-relaxed italic">"{dailyQuote}"</span>
      </button>
    </div>
  );
}
