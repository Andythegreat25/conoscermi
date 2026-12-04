import { Target, Trophy, Check } from 'lucide-react';
import type { DiaryEntry } from '../types';
import { weekProgress, awardedCount, awardNumberFor, dedicationFor } from '../utils/goal';

const LETTERS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const DAY_NAMES = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];

/** L'obiettivo della settimana in Home: i sette giorni, l'avanzamento e, a obiettivo raggiunto, la dedica. */
export function WeeklyGoalCard({ entries }: { entries: DiaryEntry[] }) {
  const p = weekProgress(entries);
  const total = awardedCount();
  const awardNumber = awardNumberFor(p.weekStart);
  const missing = p.goal - p.count;
  const percent = Math.min(100, Math.round((p.count / p.goal) * 100));

  return (
    <section
      className={`rounded-lg p-5 space-y-4 ${p.done ? 'bg-secondary/10 border border-secondary/20' : 'bg-surface-container-low'}`}
      aria-label="Obiettivo della settimana"
    >
      <div className="flex items-center gap-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${p.done ? 'bg-secondary text-on-secondary' : 'bg-primary/10 text-primary'}`}>
          {p.done ? <Trophy size={20} /> : <Target size={20} />}
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-[10px] font-bold uppercase tracking-widest ${p.done ? 'text-secondary' : 'text-primary'}`}>
            {p.done ? 'Obiettivo raggiunto' : 'Obiettivo della settimana'}
          </p>
          <p className="text-on-surface text-sm mt-0.5">
            {p.done
              ? `${p.count} giorni con un check-in`
              : missing === 1
                ? 'Ti manca un giorno'
                : `Ti mancano ${missing} giorni`}
          </p>
        </div>
        <span className="text-on-surface font-bold tabular-nums shrink-0">
          {Math.min(p.count, p.goal)}<span className="text-on-surface-variant font-medium">/{p.goal}</span>
        </span>
      </div>

      <div className="flex justify-between" role="list" aria-label="Giorni della settimana">
        {p.days.map((has, i) => {
          const isToday = i === p.todayIndex;
          const future = i > p.todayIndex;
          return (
            <div key={i} role="listitem" className="flex flex-col items-center gap-1.5" aria-label={`${DAY_NAMES[i]}: ${has ? 'check-in fatto' : future ? 'ancora da venire' : 'nessun check-in'}`}>
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  has
                    ? 'bg-primary text-on-primary'
                    : isToday
                      ? 'border-2 border-primary/60 text-primary'
                      : future
                        ? 'bg-surface-container text-outline'
                        : 'bg-surface-container-highest text-outline'
                }`}
              >
                {has ? <Check size={16} strokeWidth={3} /> : null}
              </span>
              <span className={`text-[10px] font-bold ${isToday ? 'text-primary' : 'text-on-surface-variant'}`}>{LETTERS[i]}</span>
            </div>
          );
        })}
      </div>

      <div className="h-1.5 rounded-full bg-surface-container-highest overflow-hidden" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-out ${p.done ? 'bg-secondary' : 'bg-primary'}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {p.done && (
        <p className="text-on-surface/90 text-sm leading-relaxed italic">{dedicationFor(awardNumber ?? total + 1)}</p>
      )}

      {total > 0 && (
        <p className="text-[11px] text-on-surface-variant font-medium tabular-nums">
          {total} {total === 1 ? 'settimana raggiunta' : 'settimane raggiunte'} finora
        </p>
      )}
    </section>
  );
}
