import { useState, useEffect } from 'react';
import { Feather, RefreshCw } from 'lucide-react';
import { Mood, DiaryEntry } from '../types';

const MOODS: { id: Mood; emoji: string; label: string; desc: string }[] = [
  { id: 'Difficile', emoji: '😔', label: 'Difficile', desc: 'Oggi è una sfida, ma passerà.' },
  { id: 'Arrabbiato', emoji: '😤', label: 'Arrabbiato', desc: 'Sento tensione e frustrazione.' },
  { id: 'Neutro', emoji: '😐', label: 'Neutro', desc: 'In equilibrio, senza scossoni.' },
  { id: 'Meglio', emoji: '🌱', label: 'Meglio', desc: 'Vedo la luce e sento speranza.' },
  { id: 'Forte', emoji: '🌳', label: 'Forte', desc: 'Ho il controllo e mi sento bene.' },
];

const PROMPTS = [
  "Cosa ti ha fatto sorridere oggi?",
  "Qual è una paura che vorresti lasciar andare?",
  "Per cosa provi gratitudine oggi?",
  "Qual è stata la sfida più grande di oggi?",
  "Cosa hai imparato su di te oggi?",
  "Se potessi parlare al te di ieri, cosa gli diresti?",
  "Qual è un piccolo successo che hai ottenuto oggi?",
  "Cosa ti ha dato energia oggi?",
  "Cosa ti ha tolto energia oggi?",
  "Qual è un desiderio che vorresti realizzare?",
  "Come ti sei preso cura di te oggi?",
  "C'è qualcosa che avresti voluto dire ma non hai detto?",
  "Qual è il tuo posto sicuro mentale in questo momento?",
  "Cosa ti rende unico/a?",
  "Qual è la cosa più gentile che hai fatto per qualcuno oggi?",
  "Cosa ti fa sentire in pace?",
  "Qual è una qualità che ammiri in te stesso/a?",
  "Descrivi un momento di oggi in cui ti sei sentito/a presente.",
  "Cosa vorresti perdonarti oggi?",
  "Qual è il tuo obiettivo per domani?"
];

interface CheckInProps {
  onSave: (entry: Omit<DiaryEntry, 'id' | 'timestamp' | 'date' | 'time' | 'uid'>) => void;
  /** Se oggi c'è già un check-in, la pagina lo dice invece di sembrare la prima volta. */
  alreadyCheckedIn?: boolean;
}

export function CheckIn({ onSave, alreadyCheckedIn = false }: CheckInProps) {
  const [selectedMood, setSelectedMood] = useState<Mood | null>(null);
  const [note, setNote] = useState('');
  const [currentPrompt, setCurrentPrompt] = useState('');

  useEffect(() => {
    // Select a prompt based on the date
    const today = new Date();
    const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    const index = seed % PROMPTS.length;
    setCurrentPrompt(PROMPTS[index]);
  }, []);

  const shufflePrompt = () => {
    let nextIndex;
    do {
      nextIndex = Math.floor(Math.random() * PROMPTS.length);
    } while (PROMPTS[nextIndex] === currentPrompt);
    setCurrentPrompt(PROMPTS[nextIndex]);
  };

  const handleSave = () => {
    if (!selectedMood) return;
    onSave({ mood: selectedMood, note });
    setSelectedMood(null);
    setNote('');
  };

  const selected = MOODS.find(m => m.id === selectedMood);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <section className="space-y-1">
        <p className="text-primary font-medium tracking-wide text-sm uppercase">Check-in quotidiano</p>
        <h2 className="text-3xl font-extrabold text-on-surface tracking-tight leading-tight">Come ti senti oggi?</h2>
        {alreadyCheckedIn && (
          <p className="text-on-surface-variant text-sm leading-relaxed pt-1">
            Oggi hai già fatto il check-in. Se vuoi, puoi aggiungerne un altro.
          </p>
        )}
      </section>

      {/* Cinque umori in una riga; la frase compare per quello scelto */}
      <section className="space-y-3">
        <div role="radiogroup" aria-label="Come ti senti oggi" className="grid grid-cols-5 gap-2">
          {MOODS.map((mood) => {
            const isActive = selectedMood === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => setSelectedMood(mood.id)}
                className={`flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3 border-2 transition-[transform,background-color,border-color] duration-200 active:scale-95 ${
                  isActive
                    ? 'bg-surface-container-highest border-primary/50'
                    : 'bg-surface-container-low border-transparent hover:bg-surface-container'
                }`}
              >
                <span className={`text-3xl leading-none transition-transform duration-200 ${isActive ? 'scale-110' : ''}`} aria-hidden="true">
                  {mood.emoji}
                </span>
                <span className={`text-[10px] font-bold leading-none ${isActive ? 'text-primary' : 'text-on-surface-variant'}`}>
                  {mood.label}
                </span>
              </button>
            );
          })}
        </div>
        <p className="min-h-[1.25rem] text-center text-sm text-on-surface-variant font-medium" aria-live="polite">
          {selected ? selected.desc : 'Scegli quello che somiglia di più a oggi.'}
        </p>
      </section>

      <section className="space-y-4">
        <div className="bg-primary/5 rounded-2xl p-4 border border-primary/10 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-primary">
              <Feather size={16} />
              <span className="text-xs font-bold uppercase tracking-widest">Spunto del giorno</span>
            </div>
            <button
              type="button"
              onClick={shufflePrompt}
              className="w-11 h-11 -m-2 flex items-center justify-center text-primary/60 hover:text-primary transition-colors active:rotate-180 duration-500"
              title="Cambia spunto"
              aria-label="Cambia spunto"
            >
              <RefreshCw size={18} />
            </button>
          </div>
          <p className="text-on-surface font-medium leading-snug">
            "{currentPrompt}"
          </p>
        </div>

        <div className="relative">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label="Scrivi i tuoi pensieri"
            className="w-full bg-surface-container-highest border-0 rounded-lg p-5 pb-8 text-on-surface placeholder:text-on-surface-variant/50 focus:ring-0 focus:bg-surface-container-lowest transition-all resize-none h-32"
            placeholder="Lascia fluire le tue parole qui..."
          />
          <span className="absolute bottom-3 right-4 text-[10px] uppercase tracking-widest text-on-surface-variant font-bold pointer-events-none">
            Facoltativo
          </span>
        </div>
      </section>

      {/* Il pulsante resta agganciato sopra la barra: si vede anche con la tastiera aperta o la pagina lunga */}
      <div
        className="sticky z-10 -mx-6 px-6 pt-4 pb-2 bg-gradient-to-t from-surface from-70% to-transparent"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 6.5rem)' }}
      >
        <button
          type="button"
          onClick={handleSave}
          disabled={!selectedMood}
          className="w-full h-14 rounded-full bg-gradient-to-br from-primary to-primary-soft text-on-primary font-bold text-lg shadow-[0_12px_32px_rgba(140,78,55,0.25)] hover:opacity-90 active:scale-95 transition-all duration-300 disabled:active:scale-100 disabled:shadow-none disabled:bg-none disabled:bg-surface-container-highest disabled:text-on-surface-variant"
        >
          {selectedMood ? 'Salva check-in' : 'Scegli come ti senti'}
        </button>
      </div>
    </div>
  );
}
