import { Flame, PenSquare, Heart, Quote, Activity, BookHeart, Clock, History, Moon, AlertCircle, Wind, Download } from 'lucide-react';
import { Mood, DiaryEntry } from '../types';
import { useMemo } from 'react';
import { streakDetails, hasCheckedInToday } from '../utils/streak';
import { findTimeCapsule } from '../utils/insights';
import { WeeklyGoalCard } from './WeeklyGoalCard';

interface HomeProps {
  /** Apre subito la scrittura di un nuovo pensiero. */
  onWriteNote: () => void;
  /** Apre il Diario già posizionato su una voce precisa (usato dalla capsula del tempo). */
  onOpenDiaryEntry: (entryId: string) => void;
  onNavigateToCheckIn: () => void;
  onMotivationsClick: () => void;
  lastMood?: Mood;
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
  lastMood,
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
  const totalEntries = entries.length;
  const lastEntryTime = entries[0]?.time || '--:--';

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
  const strokeDashoffset = 690 - (690 * progressPercentage);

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

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-10">
      {/* Hero Progress Section */}
      <section className="flex flex-col items-center">
        <div className="relative w-64 h-64 flex items-center justify-center">
          {/* Progress Circle SVG */}
          <svg className="w-full h-full transform -rotate-90">
            <circle className="text-surface-container" cx="128" cy="128" fill="transparent" r="110" stroke="currentColor" strokeWidth="8"></circle>
            <circle
              className={`${checkedInToday ? 'text-primary' : 'text-on-surface-variant/40'} transition-all duration-1000 ease-out`}
              cx="128" cy="128" fill="transparent" r="110" stroke="currentColor"
              strokeDasharray={checkedInToday ? "690" : "12 8"}
              strokeDashoffset={checkedInToday ? strokeDashoffset : 0}
              strokeLinecap="round" strokeWidth="12"
            ></circle>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center space-y-1">
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${checkedInToday ? 'bg-primary-container/10' : 'bg-on-surface-variant/10'}`}>
              {checkedInToday
                ? <Flame className="text-primary" size={16} fill="currentColor" />
                : <AlertCircle className="text-on-surface-variant" size={16} />
              }
              <span className={`font-bold text-sm tracking-wide ${checkedInToday ? 'text-primary' : 'text-on-surface-variant'}`}>{streak}</span>
            </div>
            <h2 className={`font-extrabold text-5xl tracking-tighter ${checkedInToday ? 'text-primary' : 'text-on-surface-variant'}`}>
              Giorno {streak}
            </h2>
            <p className="text-on-surface-variant font-medium text-sm text-center px-4">
              {streakLabel}
            </p>
            {progressLabel ? (
              <p className="text-[10px] text-primary/50 font-semibold uppercase tracking-wider">{progressLabel}</p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Quick Action Buttons */}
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

      <WeeklyGoalCard entries={entries} />

      {/* Promemoria di backup: i pensieri stanno solo su questo dispositivo */}
      {backupReminder && onOpenBackup && (
        <section className="bg-primary-container/20 border border-primary/10 rounded-lg p-5 space-y-4">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Download size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-primary">Fai un backup</p>
              <p className="text-on-surface text-sm mt-0.5 leading-relaxed">
                {backupReminder.daysSince === null
                  ? 'I tuoi pensieri stanno solo su questo telefono e non hai ancora un backup.'
                  : `Non esporti i tuoi pensieri da ${backupReminder.daysSince} giorni. Se perdi il telefono, li perdi con lui.`}
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onSnoozeBackup}
              className="flex-1 min-h-[44px] rounded-full bg-surface-container-highest text-on-surface-variant font-semibold text-sm active:scale-95 transition-transform"
            >
              Più tardi
            </button>
            <button
              type="button"
              onClick={onOpenBackup}
              className="flex-1 min-h-[44px] rounded-full bg-primary text-on-primary font-semibold text-sm active:scale-95 transition-transform"
            >
              Esporta ora
            </button>
          </div>
        </section>
      )}

      {/* Guided Breathing Card */}
      {onOpenBreathing && (
        <section>
          <button
            type="button"
            onClick={onOpenBreathing}
            className="w-full bg-surface-container-low rounded-lg p-5 flex items-center gap-4 active:scale-[0.98] transition-[transform,background-color] duration-200 hover:bg-surface-container-high text-left"
          >
            <div className="w-10 h-10 rounded-full bg-tertiary-container/30 flex items-center justify-center text-tertiary shrink-0">
              <Wind size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-tertiary">Respirazione guidata</p>
              <p className="text-on-surface-variant text-sm mt-0.5">Prenditi un momento di calma</p>
            </div>
            <span className="text-primary text-lg font-bold shrink-0" aria-hidden="true">›</span>
          </button>
        </section>
      )}

      {/* Evening Note Card */}
      {eveningReminderEnabled && onOpenEveningNote && (
        <section>
          <button
            onClick={onOpenEveningNote}
            className="w-full bg-surface-container-low rounded-lg p-5 flex items-center gap-4 active:scale-[0.98] transition-all hover:bg-surface-container-high text-left"
          >
            <div className="w-10 h-10 rounded-full bg-tertiary-container/30 flex items-center justify-center text-tertiary shrink-0">
              <Moon size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-tertiary">Nota Serale</p>
              {todayEveningNote ? (
                <p className="text-on-surface/80 text-sm line-clamp-1 mt-0.5 italic">"{todayEveningNote}"</p>
              ) : (
                <p className="text-on-surface-variant text-sm mt-0.5">Come è andata oggi?</p>
              )}
            </div>
            {!todayEveningNote && (
              <span className="text-primary text-lg font-bold shrink-0">+</span>
            )}
          </button>
        </section>
      )}

      {/* Time Capsule Section */}
      {timeCapsuleEntry && (
        <section className="animate-in zoom-in-95 duration-700">
          <div className="bg-gradient-to-br from-secondary-container/40 to-surface-container-high rounded-2xl p-6 border border-secondary/10 relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <History size={120} />
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center text-secondary">
                <History size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider">Capsula del Tempo</h3>
                <p className="text-[10px] text-on-surface-variant font-medium uppercase tracking-widest">
                  {timeCapsuleEntry.label} • {timeCapsuleEntry.entry.date}
                </p>
              </div>
            </div>
            <div className="bg-white/40 dark:bg-black/20 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <p className="private-text text-on-surface font-medium italic leading-relaxed line-clamp-3">
                "{timeCapsuleEntry.entry.note || "Nessuna nota scritta quel giorno."}"
              </p>
              <div className="mt-3 flex items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 bg-secondary/20 text-secondary rounded-full uppercase">
                  {timeCapsuleEntry.entry.mood}
                </span>
              </div>
            </div>
            <button
              onClick={() => onOpenDiaryEntry(timeCapsuleEntry.entry.id)}
              className="mt-4 w-full min-h-[44px] py-2 text-xs font-bold text-secondary uppercase tracking-widest hover:underline underline-offset-4"
            >
              Vedi nel diario →
            </button>
          </div>
        </section>
      )}

      {/* Daily Quote Card */}
      <section
        onClick={onMotivationsClick}
        className="bg-surface-container-low rounded-lg p-8 relative overflow-hidden cursor-pointer active:scale-[0.98] transition-all hover:bg-surface-container-high group"
      >
        <div className="absolute -top-4 -left-4 opacity-10 group-hover:opacity-20 transition-opacity">
          <Quote size={80} className="text-on-surface-variant fill-current" />
        </div>
        <div className="relative z-10">
          <p className="text-on-surface-variant font-body text-xl leading-relaxed italic text-center">
            "{dailyQuote}"
          </p>
          <div className="w-12 h-1 bg-primary-container/40 mx-auto mt-6 rounded-full group-hover:w-20 transition-all"></div>
        </div>
      </section>

      {/* Mood Summary & Status Grid */}
      <section className="grid grid-cols-2 gap-4">
        <div className="col-span-2 bg-surface-container rounded-lg p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-container-lowest flex items-center justify-center">
              <Activity className="text-secondary" size={20} />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-on-surface-variant font-bold">Ultimo umore</p>
              <p className="text-on-surface font-semibold">{lastMood || 'Nessuno'}</p>
            </div>
          </div>
          <div className={`w-3 h-3 rounded-full ${lastMood ? 'bg-secondary shadow-[0_0_12px_rgba(86,99,66,0.4)]' : 'bg-surface-container-highest'}`}></div>
        </div>

        <div className="bg-surface-container-low rounded-lg p-4 space-y-2">
          <BookHeart className="text-primary-container" size={24} />
          <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Pensieri</p>
          <p className="text-lg font-bold text-on-surface">{totalEntries}</p>
        </div>

        <div className="bg-surface-container-low rounded-lg p-4 space-y-2">
          <Clock className="text-tertiary-container" size={24} />
          <p className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Ultimo</p>
          <p className="text-lg font-bold text-on-surface">{lastEntryTime}</p>
        </div>
      </section>
    </div>
  );
}
