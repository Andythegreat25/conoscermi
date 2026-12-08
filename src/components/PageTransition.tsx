import { useEffect, useRef, type ReactNode } from 'react';
import { motion } from 'motion/react';

/** Ordine delle schede nella barra: da lì si ricava il verso del passaggio. */
const ORDER = ['/', '/diary', '/checkin', '/echoes', '/journey'];
const SHIFT = 22;

/**
 * Cambiando scheda la nuova pagina entra con una dissolvenza e un piccolo scivolamento nel verso
 * della barra (andando a destra arriva da destra). Solo l'entrata: la pagina precedente non
 * trattiene niente e un nuovo tocco può cambiare scheda in qualsiasi momento.
 * Con "Riduci movimento" restano solo le dissolvenze (lo decide MotionConfig).
 */
export function PageTransition({ path, children }: { path: string; children: ReactNode }) {
  const previous = useRef(path);
  const firstMount = useRef(true);

  const from = ORDER.indexOf(previous.current);
  const to = ORDER.indexOf(path);
  const direction = from === -1 || to === -1 ? 0 : Math.sign(to - from);

  useEffect(() => {
    previous.current = path;
    firstMount.current = false;
  }, [path]);

  return (
    <motion.div
      key={path}
      // alla prima apertura la pagina c'è e basta: ci pensa già la schermata iniziale
      initial={firstMount.current ? false : { opacity: 0, x: direction * SHIFT, y: direction === 0 ? 10 : 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
    >
      {children}
    </motion.div>
  );
}
