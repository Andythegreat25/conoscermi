import { useMemo } from 'react';
import { Flame, Award, Sprout, Trophy, Gem, Mountain, TrendingUp, TrendingDown, Minus, Wind } from 'lucide-react';
import { DiaryEntry, Mood } from '../types';
import { streakDetails, weekdayName } from '../utils/streak';
import { weeklySummary, moodCalendar } from '../utils/insights';
import { awardedCount } from '../utils/goal';
import { breathingStats, sessionsLabel } from '../utils/breathing';

interface JourneyProps {
  entries: DiaryEntry[];
  /** Apre il Diario sulla voce scelta (dal calendario dell'umore). */
  onOpenDiaryEntry: (entryId: string) => void;
}

// Colore di ogni umore nel calendario: gli stessi dei filtri del Diario
const MOOD_CELL: Record<Mood, string> = {
  Forte: 'bg-primary',
  Meglio: 'bg-secondary',
  Neutro: 'bg-secondary-container',
  Arrabbiato: 'bg-error',
  Difficile: 'bg-outline',
};
const LEGEND: Mood[] = ['Difficile', 'Arrabbiato', 'Neutro', 'Meglio', 'Forte'];
const WEEKDAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

const MILESTONES = [
  { days: 7,   label: '7 giorni',   Icon: Award,    gradient: 'from-secondary to-tertiary' },
  { days: 30,  label: '30 giorni',  Icon: Sprout,   gradient: 'from-primary to-primary-container' },
  { days: 90,  label: '90 giorni',  Icon: Flame,    gradient: 'from-secondary to-primary-container' },
  { days: 120, label: '120 giorni', Icon: Mountain, gradient: 'from-primary-container to-tertiary' },
  { days: 180, label: '180 giorni', Icon: Gem,      gradient: 'from-tertiary to-secondary' },
  { days: 365, label: '1 anno',     Icon: Trophy,   gradient: 'from-primary to-tertiary' },
];

export function Journey({ entries, onOpenDiaryEntry }: JourneyProps) {
  const totalEntries = entries.length;
  const { streak, record: maxStreak, pauseDay, pauseAvailable } = streakDetails(entries);
  const weeksAwarded = awardedCount();

  // Giorni dalla prima voce (le voci sono dalla più recente alla più vecchia)
  const first = totalEntries > 0 ? new Date(entries[totalEntries - 1].timestamp) : null;
  const totalDays = (() => {
    if (!first) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(first);
    start.setHours(0, 0, 0, 0);
    return Math.round((today.getTime() - start.getTime()) / 86_400_000) + 1;
  })();
  const sinceLabel = first ? first.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) : '';

  const positiveMoods = entries.filter(e => e.mood === 'Meglio' || e.mood === 'Forte').length;
  const betterPercentage = totalEntries > 0 ? Math.round((positiveMoods / totalEntries) * 100) : 0;

  // Prossimo traguardo in base ai giorni di fila di adesso
  const nextMilestone = MILESTONES.find(m => m.days > streak);
  const daysToNext = nextMilestone ? nextMilestone.days - streak : null;
  const nextPercent = nextMilestone ? Math.min(100, Math.round((streak / nextMilestone.days) * 100)) : 100;

  const summary = useMemo(() => weeklySummary(entries), [entries]);
  const calendar = useMemo(() => moodCalendar(entries), [entries]);
  // Le sessioni di respiro stanno a parte: si rileggono ogni volta che si apre la pagina
  const breathing = useMemo(() => breathingStats(), []);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
      <header className="space-y-1">
        <h2 className="text-3xl font-extrabold tracking-tight text-primary">Il Tuo Percorso</h2>
        <p className="text-on-surface-variant/70 font-medium">
          {totalDays > 0 ? `Da ${totalDays} ${totalDays === 1 ? 'giorno' : 'giorni'}, dal ${sinceLabel}.` : 'Il tuo percorso comincia oggi.'}
        </p>
      </header>

      {/* In breve: giorni di fila e i tre numeri che contano */}
      <section className="bg-surface-container-low rounded-lg p-5 space-y-5" aria-label="In breve">
        <div className="flex items-center gap-4">
          <span className="w-14 h-14 rounded-full bg-secondary/15 flex items-center justify-center text-secondary shrink-0">
            <Flame size={26} className="fill-current" />
          </span>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-extrabold text-primary tracking-tighter leading-none tabular-nums">{streak}</span>
              <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                {streak === 1 ? 'giorno di fila' : 'giorni di fila'}
              </span>
            </div>
            <p className="mt-1 text-xs text-on-surface-variant font-medium">
              {maxStreak > streak ? `Record ${maxStreak}` : maxStreak > 0 ? 'È il tuo record' : 'Il primo check-in ti aspetta'}
              {streak > 0 && (
                <>
                  {' · '}
                  {pauseAvailable
                    ? 'pausa della settimana libera'
                    : `pausa usata${pauseDay !== null ? ` (${weekdayName(pauseDay)})` : ''}`}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 border-t border-outline-variant/20 pt-4 text-center">
          <div>
            <div className="text-2xl font-extrabold text-on-surface tabular-nums">{totalEntries}</div>
            <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Pensieri</div>
          </div>
          <div className="border-x border-outline-variant/20">
            <div className="text-2xl font-extrabold text-secondary tabular-nums">{betterPercentage}%</div>
            <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Sentita meglio</div>
          </div>
          <div>
            <div className="text-2xl font-extrabold text-on-surface tabular-nums">{weeksAwarded}</div>
            <div className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              {weeksAwarded === 1 ? 'Settimana piena' : 'Settimane piene'}
            </div>
          </div>
        </div>

        {breathing.total > 0 && (
          <div className="flex items-center gap-3 border-t border-outline-variant/20 pt-4">
            <span className="w-9 h-9 rounded-full bg-tertiary/10 flex items-center justify-center text-tertiary shrink-0">
              <Wind size={18} />
            </span>
            <p className="min-w-0 text-sm text-on-surface-variant">
              <span className="font-bold text-on-surface">
                {breathing.week > 0 ? `${sessionsLabel(breathing.week)} di respiro questa settimana` : 'Nessun respiro questa settimana'}
              </span>
              {` · ${breathing.total} in tutto, circa ${breathing.minutes} ${breathing.minutes === 1 ? 'minuto' : 'minuti'}`}
            </p>
          </div>
        )}
      </section>

      {/* Calendario dell'umore */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant px-1">Calendario dell'umore</h3>
        <div className="bg-surface-container-low p-5 rounded-lg space-y-3">
          <div className="grid grid-cols-7 gap-1.5 text-center" aria-hidden="true">
            {WEEKDAYS.map((d, i) => (
              <span key={i} className="text-[10px] font-bold text-outline">{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {calendar.map((day) => {
              if (day.isFuture) return <div key={day.key} className="aspect-square invisible" />;
              const color = day.mood ? MOOD_CELL[day.mood] : 'bg-surface-container-highest/50';
              const ring = day.isToday ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface-container-low' : '';
              const label = `${day.date.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}: ${day.mood ?? 'nessun pensiero'}`;
              return day.entryId ? (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => onOpenDiaryEntry(day.entryId as string)}
                  aria-label={label}
                  title={label}
                  className={`aspect-square rounded-lg ${color} ${ring} active:scale-90 transition-transform duration-200`}
                />
              ) : (
                <div key={day.key} role="img" aria-label={label} title={label} className={`aspect-square rounded-lg ${color} ${ring}`} />
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-x-2 gap-y-2 pt-2" aria-hidden="true">
            {LEGEND.map((mood) => (
              <span key={mood} className="flex items-center gap-1.5 text-[10px] font-semibold text-on-surface-variant">
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${MOOD_CELL[mood]}`} />
                {mood}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Riepilogo della settimana */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant px-1">Ultimi 7 giorni</h3>
        {summary.daysWithEntry > 0 ? (
          <div className="bg-surface-container-low p-5 rounded-lg space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="text-2xl font-extrabold text-primary tabular-nums">
                  {summary.daysWithEntry}
                  <span className="text-sm font-bold text-on-surface-variant">/7</span>
                </div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Giorni con un pensiero</div>
              </div>
              <div>
                <div className="text-lg font-extrabold text-on-surface leading-tight py-0.5">{summary.mostFrequentMood}</div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Umore più frequente</div>
              </div>
              <div>
                <div className="text-lg font-extrabold text-on-surface capitalize leading-tight py-0.5">{summary.bestDay}</div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Giorno migliore</div>
              </div>
            </div>
            {summary.trend && (
              <div className="flex items-center gap-2 border-t border-outline-variant/20 pt-4 text-sm text-on-surface-variant">
                {summary.trend === 'up' && <TrendingUp size={18} className="text-secondary shrink-0" />}
                {summary.trend === 'down' && <TrendingDown size={18} className="text-outline shrink-0" />}
                {summary.trend === 'same' && <Minus size={18} className="text-outline shrink-0" />}
                <span>
                  {summary.trend === 'up' && 'Rispetto alla settimana scorsa il tuo umore è più alto.'}
                  {summary.trend === 'down' && 'Rispetto alla settimana scorsa il tuo umore è più basso. Succede, e scriverne aiuta.'}
                  {summary.trend === 'same' && 'Rispetto alla settimana scorsa il tuo umore è stabile.'}
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="bg-surface-container-low p-5 rounded-lg text-sm text-on-surface-variant leading-relaxed">
            Scrivi un pensiero o fai un check-in per vedere qui il riepilogo della settimana.
          </p>
        )}
      </section>

      {/* Traguardi: il prossimo con la barra, poi tutti i badge */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant px-1">Traguardi</h3>

        {nextMilestone && (
          <div className="bg-primary-container/20 border border-primary/10 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <nextMilestone.Icon size={20} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-primary/70">Prossimo</p>
                <p className="font-bold text-on-surface">{nextMilestone.label}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1.5 rounded-full bg-primary/10 overflow-hidden" aria-hidden="true">
                <div className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out" style={{ width: `${nextPercent}%` }} />
              </div>
              <p className="shrink-0 text-xs text-on-surface-variant font-medium tabular-nums">
                {daysToNext === 1 ? 'Manca 1 giorno' : `Mancano ${daysToNext} giorni`}
              </p>
            </div>
          </div>
        )}

        <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1 -mx-6 px-6">
          {MILESTONES.map(({ days, label, Icon, gradient }) => {
            const unlocked = maxStreak >= days; // usa il record storico: i badge non si perdono mai
            const isNext = !unlocked && nextMilestone?.days === days;
            return (
              <div
                key={days}
                className={`flex-shrink-0 w-28 p-4 rounded-lg text-center flex flex-col items-center gap-2 transition-all ${
                  unlocked
                    ? `bg-gradient-to-br ${gradient} shadow-md`
                    : isNext
                      ? 'bg-surface-container-lowest border-2 border-primary/30'
                      : 'bg-surface-container-highest opacity-50 grayscale'
                }`}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  unlocked ? 'bg-white/20 text-white backdrop-blur-md' : 'bg-on-surface-variant/10 text-on-surface-variant'
                }`}>
                  <Icon className={unlocked ? 'fill-current' : ''} size={20} />
                </div>
                <span className={`text-sm font-bold leading-tight ${unlocked ? 'text-white' : 'text-on-surface'}`}>
                  {label}
                  {isNext && (
                    <><br /><span className="text-[10px] font-medium opacity-70">PROSSIMO</span></>
                  )}
                  {unlocked && (
                    <><br /><span className="text-[10px] font-medium opacity-80">✓ RAGGIUNTO</span></>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
