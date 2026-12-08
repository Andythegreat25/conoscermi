import { Moon, X, Send } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { motion, animate, useDragControls, useMotionValue, useTransform } from 'motion/react';
import { useScrollLock } from '../utils/useScrollLock';

interface EveningNoteProps {
  existingNote?: string;
  onSave: (note: string) => void;
  onClose: () => void;
}

const EVENING_PROMPTS = [
  "Com'è andata oggi?",
  "Cosa ti ha sorpreso oggi?",
  "Di cosa sei grata oggi?",
  "Qual è stato il momento più bello della giornata?",
  "C'è qualcosa che ti pesa ancora?",
  "Cosa vorresti lasciare andare prima di dormire?",
  "Cosa hai imparato oggi su di te?",
  "Come ti senti adesso, in questo momento?",
];

/** Dove arriverebbe il dito se continuasse a decelerare come uno scorrimento (formula di Apple). */
const project = (velocity: number, decelerationRate = 0.998) =>
  ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function EveningNote({ existingNote, onSave, onClose }: EveningNoteProps) {
  const [note, setNote] = useState(existingNote || '');

  // Il foglio segue il dito: y è l'unica fonte e lo sfondo si schiarisce man mano che scende
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const y = useMotionValue(window.innerHeight);
  const scrimOpacity = useTransform(y, [0, 320], [1, 0]);
  const closing = useRef(false);

  // Entrata dal basso. Con "Riduci movimento" il foglio compare e basta.
  useEffect(() => {
    if (prefersReducedMotion()) {
      y.set(0);
      return;
    }
    const controls = animate(y, 0, { type: 'spring', bounce: 0, duration: 0.4 });
    return () => controls.stop();
  }, [y]);

  /** Esce dal basso, da dove è arrivato, partendo dalla posizione e dalla velocità di adesso. */
  const dismiss = (velocity = 0) => {
    if (closing.current) return;
    closing.current = true;
    if (prefersReducedMotion()) {
      onClose();
      return;
    }
    const height = sheetRef.current?.offsetHeight ?? window.innerHeight;
    animate(y, height + 40, { type: 'spring', bounce: 0, duration: 0.35, velocity, onComplete: onClose });
  };

  useScrollLock(true);

  // ── Keyboard-aware bottom padding ────────────────────────────────────────
  // When the virtual keyboard opens, visualViewport.height shrinks.
  // We push the sheet up by adding the keyboard height as bottom padding.
  const [bottomPad, setBottomPad] = useState(40); // default ≈ pb-10

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => {
      const keyboardH = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      // Keep at least 40 px of breathing room at the bottom
      setBottomPad(keyboardH > 0 ? keyboardH + 16 : 40);
    };

    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  const today = new Date();
  const promptIndex =
    (today.getFullYear() * 10000 +
      (today.getMonth() + 1) * 100 +
      today.getDate()) %
    EVENING_PROMPTS.length;
  const prompt = EVENING_PROMPTS[promptIndex];

  const handleSave = () => {
    const trimmed = note.trim();
    if (trimmed) {
      onSave(trimmed);
    } else {
      dismiss();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center">
      <motion.div
        aria-hidden="true"
        style={{ opacity: scrimOpacity }}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => dismiss()}
      />
        <motion.div
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          aria-label="Nota serale"
          // il dito la trascina solo dall'intestazione: nel testo si scrive e si scorre
          drag="y"
          dragControls={dragControls}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }}
          // verso l'alto non c'è altro da vedere: resistenza crescente; verso il basso libero
          dragElastic={{ top: 0.08, bottom: 1 }}
          dragMomentum={false}
          onDragStart={() => (document.activeElement as HTMLElement | null)?.blur()}
          onDragEnd={(_, info) => {
            const height = sheetRef.current?.offsetHeight ?? 400;
            const landing = y.get() + project(info.velocity.y);
            if (landing > height * 0.4) {
              dismiss(info.velocity.y);
            } else {
              animate(y, 0, { type: 'spring', bounce: 0.15, duration: 0.4, velocity: info.velocity.y });
            }
          }}
          // px-6 pt-2 — bottom padding handled by inline style (keyboard-aware)
          style={{
            y,
            paddingBottom:
              bottomPad === 40
                ? 'calc(40px + env(safe-area-inset-bottom))'
                : `${bottomPad}px`,
          }}
          className="relative w-full max-w-[430px] bg-surface rounded-t-3xl px-6 pt-2 space-y-5 shadow-2xl overflow-y-auto overscroll-contain max-h-[92dvh]"
        >
          {/* Intestazione: da qui il foglio si trascina */}
          <div
            className="touch-none cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => dragControls.start(e)}
          >
          <div className="flex justify-center py-2" aria-hidden="true">
            <span className="h-1.5 w-10 rounded-full bg-outline-variant" />
          </div>
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-tertiary-container/40 flex items-center justify-center text-tertiary">
                <Moon size={20} />
              </div>
              <div>
                <h3 className="font-bold text-on-surface text-lg">Nota Serale</h3>
                <p className="text-xs text-on-surface-variant">
                  {today.toLocaleDateString('it-IT', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                </p>
              </div>
            </div>
            <button
              onClick={() => dismiss()}
              aria-label="Chiudi"
              className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container transition-colors"
            >
              <X size={20} />
            </button>
          </div>
          </div>

          {/* Prompt */}
          <p className="text-on-surface-variant italic text-base leading-relaxed">
            "{prompt}"
          </p>

          {/* Textarea */}
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            autoFocus
            rows={5}
            placeholder="Scrivi liberamente come stai..."
            className="w-full bg-surface-container-low rounded-2xl p-4 text-on-surface placeholder:text-outline/50 resize-none border-none focus:ring-2 focus:ring-tertiary/40 outline-none leading-relaxed"
          />

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={() => dismiss()}
              className="flex-1 h-12 rounded-full bg-surface-container-highest text-on-surface-variant font-semibold text-sm active:scale-95 transition-transform"
            >
              Annulla
            </button>
            <button
              onClick={handleSave}
              disabled={!note.trim()}
              className="flex-1 h-12 rounded-full bg-gradient-to-r from-tertiary to-secondary text-on-secondary font-semibold text-sm active:scale-95 transition-transform disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <Send size={16} />
              {existingNote ? 'Aggiorna' : 'Salva'}
            </button>
          </div>
        </motion.div>
    </div>
  );
}
