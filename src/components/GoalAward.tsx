import { useEffect, useRef } from 'react';
import { Trophy } from 'lucide-react';
import { useScrollLock } from '../utils/useScrollLock';

interface GoalAwardProps {
  /** Quale premio è, contando tutti (1 = il primo). */
  number: number;
  goal: number;
  dedication: string;
  onClose: () => void;
}

/** Il premio per l'obiettivo della settimana, con una dedica. Resta finché non lo chiudi. */
export function GoalAward({ number, goal, dedication, onClose }: GoalAwardProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useScrollLock(true);

  useEffect(() => {
    buttonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-award-title"
      className="fixed inset-0 z-[95] bg-black/45 flex items-center justify-center p-6 animate-in fade-in duration-300"
    >
      <div className="w-full max-w-[340px] bg-surface rounded-3xl p-8 text-center space-y-5 shadow-[0_24px_64px_rgba(0,0,0,0.35)] animate-in zoom-in-95 duration-500">
        <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-primary to-primary-soft text-on-primary flex items-center justify-center shadow-lg">
          <Trophy size={38} strokeWidth={2} />
        </div>

        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary/70">Obiettivo della settimana</p>
          <h2 id="goal-award-title" className="text-3xl font-extrabold tracking-tight text-on-surface">Raggiunto</h2>
          <p className="text-sm text-on-surface-variant tabular-nums">{goal} giorni con un check-in</p>
        </div>

        <p className="text-on-surface leading-relaxed italic">{dedication}</p>

        <p className="inline-block text-[11px] font-bold uppercase tracking-widest text-secondary bg-secondary/10 rounded-full px-3 py-1 tabular-nums">
          Premio n. {number}
        </p>

        <button
          ref={buttonRef}
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] rounded-full bg-primary text-on-primary font-bold active:scale-95 transition-transform"
        >
          Grazie
        </button>
      </div>
    </div>
  );
}
