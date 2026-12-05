import { useEffect, useState } from 'react';

type Phase = 'morning' | 'day' | 'evening';

// Mattina 5-11, giorno 11-18, sera e notte dalle 18 alle 5
function phaseOf(date: Date): Phase {
  const h = date.getHours();
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 18) return 'day';
  return 'evening';
}

const PHASES: Phase[] = ['morning', 'day', 'evening'];

/**
 * Sfondo fisso dietro i contenuti. Tre gradienti (mattina, giorno, sera) sono sempre nel DOM
 * e si sfumano l'uno nell'altro quando cambia l'ora. Solo CSS statico: niente animazioni
 * continue, nessun costo quando la pagina è ferma.
 */
export function AmbientBackground({ inside = false }: { inside?: boolean }) {
  const [phase, setPhase] = useState<Phase>(() => phaseOf(new Date()));

  useEffect(() => {
    const update = () => setPhase(phaseOf(new Date()));
    const id = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('focus', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('focus', update);
    };
  }, []);

  return (
    // inside: dentro una schermata a pieno schermo con il proprio fondo (blocco PIN), dove deve
    // stare sotto il contenuto invece che sopra
    <div className={inside ? 'ambient -z-10' : 'ambient'} aria-hidden="true" data-phase={phase}>
      {PHASES.map((p) => (
        <div key={p} className={`ambient-layer ambient-${p}`} data-on={p === phase ? '' : undefined} />
      ))}
      <div className="ambient-grain" />
    </div>
  );
}
