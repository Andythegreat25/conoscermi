import { useEffect, useRef } from 'react';

interface SaveReceiptProps {
  title: string;
  subtitle?: string;
  onDone: () => void;
}

/**
 * Conferma di salvataggio: una scheda con la spunta che si disegna, per due secondi.
 * Non blocca niente: si può continuare a toccare l'app mentre c'è.
 */
export function SaveReceipt({ title, subtitle, onDone }: SaveReceiptProps) {
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const id = window.setTimeout(() => doneRef.current(), 2400);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 z-[90] flex justify-center px-6 pointer-events-none"
      style={{ top: 'calc(5rem + env(safe-area-inset-top))' }}
    >
      <div className="receipt-card flex items-center gap-4 bg-surface-container-lowest border border-outline-variant/30 shadow-[0_12px_32px_rgba(40,30,25,0.16)] rounded-2xl pl-4 pr-6 py-3.5">
        <span className="w-11 h-11 rounded-full bg-secondary/15 text-secondary flex items-center justify-center shrink-0">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path className="check-draw" d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <span className="min-w-0">
          <span className="block font-bold text-on-surface">{title}</span>
          {subtitle && <span className="block text-sm text-on-surface-variant tabular-nums">{subtitle}</span>}
        </span>
      </div>
    </div>
  );
}
