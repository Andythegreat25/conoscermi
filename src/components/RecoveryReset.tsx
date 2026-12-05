import { useState, useRef, useEffect } from 'react';
import { KeyRound, ArrowLeft } from 'lucide-react';
import { PinLock } from './PinLock';
import { AmbientBackground } from './AmbientBackground';
import { unlockVaultWithRecovery, normalizeRecoveryCode } from '../utils/vault';
import { useScrollLock } from '../utils/useScrollLock';

interface RecoveryResetProps {
  /** Il nuovo PIN è stato scelto: l'app si può aprire. */
  onDone: () => void;
  onCancel: () => void;
}

/**
 * "Ho dimenticato il PIN": si inserisce la chiave di recupero, che riapre i dati, e poi si
 * sceglie un nuovo PIN. Senza la chiave di recupero i dati cifrati non si possono riaprire.
 */
export function RecoveryReset({ onDone, onCancel }: RecoveryResetProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useScrollLock(true);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Dopo la verifica si sceglie un nuovo PIN: salvarlo richiude la chiave dei dati con quello
  if (verified) {
    return (
      <PinLock
        isSetup
        title="Scegli un nuovo PIN"
        subtitle="I tuoi dati sono di nuovo aperti. Scegli un codice a 6 cifre."
        onUnlock={onDone}
      />
    );
  }

  const submit = async () => {
    if (busy) return;
    if (normalizeRecoveryCode(code).length < 20) {
      setError('La chiave ha 20 caratteri, in gruppi da quattro.');
      return;
    }
    setBusy(true);
    setError(null);
    const ok = await unlockVaultWithRecovery(code);
    setBusy(false);
    if (ok) setVerified(true);
    else setError('Questa chiave non apre i dati. Controlla di averla copiata bene.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chiave di recupero"
      className="fixed inset-0 bg-surface z-[100] flex flex-col items-center justify-center p-6 overflow-y-auto"
    >
      <AmbientBackground inside />
      <div className="w-full max-w-[340px] space-y-8 text-center">
        <div className="space-y-4 flex flex-col items-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
            <KeyRound size={32} />
          </div>
          <h2 className="text-2xl font-black text-on-surface tracking-tight">Chiave di recupero</h2>
          <p className="text-on-surface-variant text-sm font-medium leading-relaxed">
            Inserisci la chiave che ti è stata mostrata quando hai attivato la cifratura. Poi sceglierai un nuovo PIN.
          </p>
        </div>

        <div className="space-y-3">
          <label htmlFor="recovery-code" className="sr-only">Chiave di recupero</label>
          <input
            id="recovery-code"
            ref={inputRef}
            value={code}
            onChange={e => {
              setCode(e.target.value.toUpperCase());
              setError(null);
            }}
            onKeyDown={e => {
              if (e.key === 'Enter') void submit();
            }}
            placeholder="ABCD-EFGH-JKMN-PQRS-TUVW"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="w-full text-center font-mono text-lg tracking-wider bg-surface-container-low text-on-surface rounded-xl px-4 py-4 outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="min-h-[20px]" aria-live="polite">
            {error && <p className="text-error text-sm font-bold">{error}</p>}
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => void submit()}
            disabled={busy}
            className="w-full min-h-[48px] rounded-full bg-primary text-on-primary font-bold active:scale-95 transition-transform disabled:opacity-60"
          >
            {busy ? 'Controllo…' : 'Continua'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center justify-center gap-2 mx-auto text-primary font-bold text-sm min-h-[44px] px-4"
          >
            <ArrowLeft size={16} />
            Torna al PIN
          </button>
        </div>
      </div>
    </div>
  );
}
