import { useState, useRef, useEffect } from 'react';
import { KeyRound, Copy, Download, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useScrollLock } from '../utils/useScrollLock';

interface RecoveryKeyDialogProps {
  code: string;
  /** Cosa succede quando confermi di averla salvata (per esempio cifrare i dati). */
  onConfirm: () => Promise<void>;
  /** Chiude senza fare nulla. Non c'è se la chiave è già in uso. */
  onCancel?: () => void;
  confirmLabel?: string;
}

/**
 * Mostra la chiave di recupero. Si conferma solo dopo aver spuntato di averla salvata:
 * senza PIN e senza questa chiave i dati cifrati non si riaprono.
 */
export function RecoveryKeyDialog({ code, onConfirm, onCancel, confirmLabel = 'Attiva la cifratura' }: RecoveryKeyDialogProps) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useScrollLock(true);
  useEffect(() => {
    cardRef.current?.focus();
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Chiave copiata');
    } catch {
      toast.error('Non riesco a copiarla: scrivila a mano.');
    }
  };

  const download = () => {
    const text = `Chiave di recupero di Conoscermi\n\n${code}\n\nServe per riaprire il diario se dimentichi il PIN. Conservala in un posto sicuro, lontano da questo telefono.\n`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'conoscermi-chiave-di-recupero.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recovery-title"
      className="fixed inset-0 z-[95] bg-black/45 flex items-center justify-center p-5 overflow-y-auto"
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        className="w-full max-w-[360px] bg-surface rounded-3xl p-7 space-y-5 shadow-[0_24px_64px_rgba(0,0,0,0.35)] outline-none my-auto"
      >
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <KeyRound size={24} />
          </span>
          <h2 id="recovery-title" className="text-xl font-extrabold tracking-tight text-on-surface">La tua chiave di recupero</h2>
        </div>

        <p className="text-sm text-on-surface-variant leading-relaxed">
          Se dimentichi il PIN, questa chiave è l'unico modo per riaprire il diario. Non te la mostrerò più. Conservala fuori da questo telefono: un gestore di password, un foglio in un cassetto.
        </p>

        <div
          className="font-mono text-[17px] font-bold tracking-normal text-center text-on-surface bg-surface-container-low rounded-2xl px-2 py-5 select-all whitespace-nowrap overflow-x-auto"
          aria-label={`Chiave di recupero: ${code.split('').join(' ')}`}
        >
          {code}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => void copy()}
            className="flex-1 flex items-center justify-center gap-2 min-h-[44px] rounded-full bg-surface-container-highest text-primary font-bold text-sm active:scale-95 transition-transform"
          >
            <Copy size={16} /> Copia
          </button>
          <button
            type="button"
            onClick={download}
            className="flex-1 flex items-center justify-center gap-2 min-h-[44px] rounded-full bg-surface-container-highest text-primary font-bold text-sm active:scale-95 transition-transform"
          >
            <Download size={16} /> Salva file
          </button>
        </div>

        <label className="flex items-start gap-3 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={saved}
            onChange={e => setSaved(e.target.checked)}
            className="mt-0.5 w-5 h-5 accent-primary shrink-0"
          />
          <span className="text-sm text-on-surface leading-snug">Ho salvato la chiave in un posto sicuro</span>
        </label>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => void confirm()}
            disabled={!saved || busy}
            className="w-full min-h-[48px] rounded-full bg-primary text-on-primary font-bold active:scale-95 transition-transform disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {busy ? 'Un momento…' : (<><Check size={18} /> {confirmLabel}</>)}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="w-full min-h-[44px] text-on-surface-variant font-bold text-sm"
            >
              Annulla
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
