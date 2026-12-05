import { Check } from 'lucide-react';
import { awardedCount, awardNumberFor, dedicationFor, type WeekProgress } from '../utils/goal';

const LETTERS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
const DAY_NAMES = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];

/**
 * La settimana dentro la scheda "Oggi" della Home: i sette giorni, una frase di stato e, a
 * obiettivo raggiunto, la dedica.
 */
export function WeekStrip({ progress: p }: { progress: WeekProgress }) {
  const missing = p.goal - p.count;
  const percent = Math.min(100, Math.round((p.count / p.goal) * 100));
  const awardNumber = awardNumberFor(p.weekStart);
  const total = awardedCount();

  return (
    <div className="space-y-3" aria-label="Obiettivo della settimana">
      <div className="flex justify-between" role="list" aria-label="Giorni della settimana">
        {p.days.map((has, i) => {
          const isToday = i === p.todayIndex;
          const future = i > p.todayIndex;
          return (
            <div
              key={i}
              role="listitem"
              className="flex flex-col items-center gap-1"
              aria-label={`${DAY_NAMES[i]}: ${has ? 'check-in fatto' : future ? 'ancora da venire' : 'nessun check-in'}`}
            >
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

      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 rounded-full bg-surface-container-highest overflow-hidden" aria-hidden="true">
          <div
            className={`h-full rounded-full transition-[width] duration-700 ease-out ${p.done ? 'bg-secondary' : 'bg-primary'}`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="text-xs text-on-surface-variant font-medium tabular-nums shrink-0">
          {p.done
            ? `Obiettivo raggiunto · ${Math.min(p.count, p.goal)} su ${p.goal}`
            : `${missing === 1 ? 'Ti manca un giorno' : `Ti mancano ${missing} giorni`} · ${p.count} su ${p.goal}`}
        </p>
      </div>

      {p.done && (
        <p className="text-on-surface/90 text-sm leading-relaxed italic">{dedicationFor(awardNumber ?? total + 1)}</p>
      )}
    </div>
  );
}
