import { useMemo } from 'react';
import { PenSquare, Heart, Flame, Leaf, Award, Sprout, Trophy, Gem, Mountain, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { DiaryEntry, Mood } from '../types';
import { streakDetails, weekdayName } from '../utils/streak';
import { weeklySummary, moodCalendar } from '../utils/insights';
import { awardedCount } from '../utils/goal';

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
  { days: 7,   label: '7 Giorni',   Icon: Award,    gradient: 'from-secondary to-tertiary',               textColor: 'text-white' },
  { days: 30,  label: '30 Giorni',  Icon: Sprout,   gradient: 'from-primary to-primary-container',         textColor: 'text-white' },
  { days: 90,  label: '90 Giorni',  Icon: Flame,    gradient: 'from-secondary to-primary-container',       textColor: 'text-white' },
  { days: 120, label: '120 Giorni', Icon: Mountain, gradient: 'from-primary-container to-tertiary',         textColor: 'text-white' },
  { days: 180, label: '180 Giorni', Icon: Gem,     gradient: 'from-tertiary to-secondary',                textColor: 'text-white' },
  { days: 365, label: '1 Anno',     Icon: Trophy,   gradient: 'from-primary to-tertiary',                  textColor: 'text-white' },
];

export function Journey({ entries, onOpenDiaryEntry }: JourneyProps) {
  // Calculate total days since first entry
  const calculateTotalDays = () => {
    if (!entries || entries.length === 0) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // entries are sorted newest first, so the last element is the oldest
    const firstDate = new Date(entries[entries.length - 1].timestamp);
    firstDate.setHours(0, 0, 0, 0);

    const diffTime = today.getTime() - firstDate.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    return diffDays + 1; // Day 1 is the first day
  };

  const totalDays = calculateTotalDays();
  const totalEntries = entries.length;
  const { streak, record: maxStreak, pauseDay, pauseAvailable } = streakDetails(entries);
  const weeksAwarded = awardedCount();

  // Calculate "Sentita meglio" percentage
  const positiveMoods = entries.filter(e => e.mood === 'Meglio' || e.mood === 'Forte').length;
  const betterPercentage = totalEntries > 0 ? Math.round((positiveMoods / totalEntries) * 100) : 0;

  // Next milestone to reach (based on current streak to keep motivation)
  const nextMilestone = MILESTONES.find(m => m.days > streak);
  const daysToNext = nextMilestone ? nextMilestone.days - streak : null;

  // Calculate trend data for the last 14 days
  const getTrendData = () => {
    const data = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const moodScores: Record<Mood, number> = {
      'Difficile': 20,
      'Arrabbiato': 40,
      'Neutro': 60,
      'Meglio': 80,
      'Forte': 100
    };

    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const start = new Date(d); start.setHours(0, 0, 0, 0);
      const end = new Date(d);   end.setHours(23, 59, 59, 999);

      const dayEntries = entries.filter(e => e.timestamp >= start.getTime() && e.timestamp <= end.getTime());
      if (dayEntries.length > 0) {
        const avgScore = dayEntries.reduce((acc, curr) => acc + moodScores[curr.mood], 0) / dayEntries.length;
        data.push({ score: avgScore, isToday: i === 0 });
      } else {
        data.push({ score: 0, isToday: i === 0 });
      }
    }
    return data;
  };

  const trendData = getTrendData();

  const summary = useMemo(() => weeklySummary(entries), [entries]);
  const calendar = useMemo(() => moodCalendar(entries), [entries]);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
      <header className="space-y-1">
        <h2 className="text-3xl font-extrabold tracking-tight text-primary">Il Tuo Percorso</h2>
        <p className="text-on-surface-variant/70 font-medium">Ogni piccolo passo è una vittoria.</p>
      </header>

      {/* Hero Section: Days Counter */}
      <section className="relative overflow-hidden bg-surface-container-low p-8 rounded-lg flex flex-col items-center justify-center text-center">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-8 -left-8 w-40 h-40 bg-secondary/5 rounded-full blur-2xl"></div>

        <span className="text-8xl font-extrabold text-primary tracking-tighter leading-none mb-2">{totalDays}</span>
        <span className="text-sm font-bold text-on-surface-variant uppercase tracking-[0.2em]">Giorni di Rinascita</span>

        <div className="mt-6 flex items-center gap-2 px-4 py-2 bg-secondary-container text-on-secondary-container rounded-full text-xs font-bold uppercase tracking-wider">
          <Leaf size={14} className="fill-current" />
          {streak > 0 ? "Sei in un momento di crescita" : "Inizia il tuo percorso oggi"}
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-2 gap-4">
        <div className="bg-surface-container-highest/40 p-5 rounded-lg flex flex-col justify-between aspect-square">
          <PenSquare className="text-primary" size={28} />
          <div>
            <div className="text-2xl font-bold text-on-surface">{totalEntries}</div>
            <div className="text-xs text-on-surface-variant font-medium uppercase tracking-wider">Pensieri scritti</div>
          </div>
        </div>

        <div className="bg-secondary-container/30 p-5 rounded-lg flex flex-col justify-between aspect-square border border-secondary/10">
          <Flame className="text-secondary fill-current" size={28} />
          <div>
            <div className="text-2xl font-bold text-on-surface">{streak}</div>
            <div className="text-xs text-on-surface-variant font-medium uppercase tracking-wider">Giorni di fila</div>
            {maxStreak > streak && (
              <div className="text-[10px] text-secondary/70 font-bold mt-0.5">Record: {maxStreak}</div>
            )}
            {streak > 0 && (
              <div className="text-[10px] text-on-surface-variant/70 font-medium mt-0.5">
                {pauseAvailable
                  ? 'Pausa della settimana: libera'
                  : `Pausa usata${pauseDay !== null ? ` (${weekdayName(pauseDay)})` : ''}`}
              </div>
            )}
          </div>
        </div>

        <div className="col-span-2 bg-surface-container p-6 rounded-lg flex items-center justify-between">
          <div className="space-y-1">
            <div className="text-3xl font-bold text-secondary">{betterPercentage}%</div>
            <div className="text-xs text-on-surface-variant font-medium uppercase tracking-wider">Sentita meglio</div>
          </div>
          <div className="w-16 h-16 relative">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path className="text-secondary/10" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3" />
              <path className="text-secondary transition-all duration-1000 ease-out" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray={`${betterPercentage}, 100`} strokeWidth="3" />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center">
              <Leaf className="text-secondary" size={18} />
            </span>
          </div>
        </div>
      </section>

      {/* Mood Trend Section */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant px-1">Tendenza Umore (Ultimi 14 gg)</h3>
        <div className="bg-surface-container-low p-6 rounded-lg h-48 flex items-end justify-between gap-2">
          {trendData.map((item, i) => (
            <div
              key={i}
              className={`flex-1 rounded-t-full transition-all duration-1000 ${
                item.isToday ? 'bg-secondary border-t-4 border-secondary-container' :
                item.score > 0 ? (item.score >= 80 ? 'bg-primary/40' : 'bg-secondary/40') : 'bg-surface-container-highest/20'
              }`}
              style={{ height: `${Math.max(item.score, 5)}%`, opacity: item.isToday ? 1 : (item.score > 0 ? (item.score / 100) * 0.8 + 0.2 : 0.3) }}
            ></div>
          ))}
        </div>
      </section>

      {/* Riepilogo della settimana */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant px-1">Questa settimana</h3>
        {summary.daysWithEntry > 0 ? (
          <div className="bg-surface-container-low p-6 rounded-lg space-y-5">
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
          <p className="bg-surface-container-low p-6 rounded-lg text-sm text-on-surface-variant leading-relaxed">
            Scrivi un pensiero o fai un check-in per vedere qui il riepilogo della settimana.
          </p>
        )}
      </section>

      {/* Calendario dell'umore */}
      <section className="space-y-4">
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
          <div className="flex items-center justify-between pt-2" aria-hidden="true">
            {LEGEND.map((mood) => (
              <span key={mood} className="flex items-center gap-1.5 text-[10px] font-semibold text-on-surface-variant">
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${MOOD_CELL[mood]}`} />
                {mood}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Next Milestone Banner */}
      {nextMilestone && streak > 0 && (
        <section className="bg-primary-container/20 border border-primary/10 rounded-lg p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <nextMilestone.Icon size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-primary/70">Prossimo traguardo</p>
            <p className="font-bold text-on-surface">{nextMilestone.label}</p>
          </div>
          <div className="shrink-0 text-right">
            <span className="text-2xl font-extrabold text-primary">{daysToNext}</span>
            <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">
              {daysToNext === 1 ? 'giorno' : 'giorni'}
            </p>
          </div>
        </section>
      )}

      {/* Obiettivi settimanali raggiunti */}
      <section className="bg-surface-container-low rounded-lg p-5 flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-secondary/15 flex items-center justify-center text-secondary shrink-0">
          <Trophy size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-secondary">Obiettivi settimanali</p>
          <p className="font-bold text-on-surface tabular-nums">
            {weeksAwarded === 0
              ? 'Il primo premio ti aspetta'
              : `${weeksAwarded} ${weeksAwarded === 1 ? 'settimana raggiunta' : 'settimane raggiunte'}`}
          </p>
        </div>
      </section>

      {/* Milestones Section */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant px-1">Traguardi</h3>
        <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2 -mx-6 px-6">
          {MILESTONES.map(({ days, label, Icon, gradient }) => {
            const unlocked = maxStreak >= days; // usa il record storico: i badge non si perdono mai
            const isNext = !unlocked && nextMilestone?.days === days;
            return (
              <div
                key={days}
                className={`flex-shrink-0 w-32 p-6 rounded-lg text-center flex flex-col items-center gap-3 transition-all ${
                  unlocked
                    ? `bg-gradient-to-br ${gradient} shadow-md scale-105 mx-1`
                    : isNext
                      ? 'bg-surface-container-lowest border-2 border-primary/30'
                      : 'bg-surface-container-highest opacity-50 grayscale'
                }`}
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  unlocked ? 'bg-white/20 text-white backdrop-blur-md' : 'bg-on-surface-variant/10 text-on-surface-variant'
                }`}>
                  <Icon className={unlocked ? 'fill-current' : ''} size={24} />
                </div>
                <span className={`text-sm font-bold leading-tight ${unlocked ? 'text-white' : 'text-on-surface'}`}>
                  {label}
                  {isNext && !unlocked && (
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
