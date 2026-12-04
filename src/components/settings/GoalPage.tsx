import { Trophy } from 'lucide-react';
import { GOAL_OPTIONS } from '../../utils/goal';
import { SubPage } from './ui';

const HINTS: Record<number, string> = {
  3: 'Un ritmo leggero',
  5: 'Il ritmo consigliato',
  7: 'Ogni giorno della settimana',
};

interface GoalPageProps {
  onBack: () => void;
  goal: number;
  onGoalChange: (goal: number) => void;
  awarded: number;
}

export function GoalPage({ onBack, goal, onGoalChange, awarded }: GoalPageProps) {
  return (
    <SubPage title="Obiettivo settimanale" onBack={onBack}>
      <p className="text-on-surface-variant text-sm leading-relaxed px-1">
        Scegli quanti giorni a settimana, da lunedì a domenica, vuoi fare un check-in. Quando ci arrivi ricevi un premio con una dedica. Non serve farli di fila: contano i giorni con un check-in, in qualsiasi ordine.
      </p>

      <div className="bg-surface-container p-6 rounded-lg space-y-3" role="group" aria-label="Giorni a settimana">
        {GOAL_OPTIONS.map(option => (
          <button
            key={option}
            onClick={() => onGoalChange(option)}
            aria-pressed={goal === option}
            className={`w-full flex items-center justify-between gap-4 p-4 min-h-[56px] rounded-xl transition-all text-left ${
              goal === option
                ? 'bg-surface-container-lowest text-on-surface border-2 border-primary shadow-sm'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-highest/50'
            }`}
          >
            <span className="min-w-0">
              <span className="block font-medium tabular-nums">{option} check-in a settimana</span>
              {HINTS[option] && <span className="block text-xs text-on-surface-variant font-normal">{HINTS[option]}</span>}
            </span>
            <div className={`w-5 h-5 shrink-0 rounded-full border-2 ${goal === option ? 'border-primary bg-primary' : 'border-outline-variant'}`}>
              {goal === option && <div className="w-full h-full flex items-center justify-center"><div className="w-1.5 h-1.5 bg-on-primary rounded-full"></div></div>}
            </div>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-4 bg-secondary/10 rounded-2xl px-5 py-4">
        <span className="w-10 h-10 rounded-full bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
          <Trophy size={20} />
        </span>
        <p className="font-bold text-on-surface tabular-nums">
          {awarded === 0
            ? 'Nessun premio ancora'
            : `${awarded} ${awarded === 1 ? 'settimana raggiunta' : 'settimane raggiunte'}`}
        </p>
      </div>
    </SubPage>
  );
}
