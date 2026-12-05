import { useState, useEffect, useRef } from 'react';
import { Lock, Check, X, ShieldCheck, Fingerprint } from 'lucide-react';
import { useScrollLock } from '../utils/useScrollLock';
import { AmbientBackground } from './AmbientBackground';
import { isBiometricEnabled, unlockWithBiometric } from '../utils/biometric';
import { vaultEnabled, vaultUnlocked, unlockVaultWithPin } from '../utils/vault';
import {
  savePin,
  verifyPin,
  pinPauseRemaining,
  registerPinFailure,
  registerPinSuccess,
} from '../utils/pin';

interface PinLockProps {
  /** Con il PIN riuscito arriva anche il PIN digitato: serve a chi deve ricifrare qualcosa. */
  onUnlock: (method?: 'pin' | 'biometric', pin?: string) => void;
  isSetup?: boolean;
  /** Se presente (e la cifratura è attiva) compare "Ho dimenticato il PIN". */
  onForgot?: () => void;
  /** Offre lo sblocco con impronta o volto, se attivato. Solo per entrare nell'app, mai per le verifiche. */
  allowBiometric?: boolean;
  /** Titolo e testo alternativi, per usare la schermata come verifica del PIN attuale. */
  title?: string;
  subtitle?: string;
  /** Se presente compare "Annulla": serve quando la schermata si apre da dentro l'app. */
  onCancel?: () => void;
}

function formatPause(ms: number): string {
  const total = Math.ceil(ms / 1000);
  if (total < 60) return `${total} s`;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function PinLock({ onUnlock, isSetup = false, allowBiometric = false, onForgot, title, subtitle, onCancel }: PinLockProps) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [error, setError] = useState<string | null>(null);
  const [pauseMs, setPauseMs] = useState(() => (isSetup ? 0 : pinPauseRemaining()));
  const busyRef = useRef(false);
  const onUnlockRef = useRef(onUnlock);
  onUnlockRef.current = onUnlock;

  // La schermata copre tutta la pagina: lo sfondo non deve scorrere
  useScrollLock(true);

  // Il focus passa dentro la schermata, così da tastiera non si finisce nell'app sotto
  const firstKeyRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    firstKeyRef.current?.focus();
  }, []);

  // Conto alla rovescia durante la pausa dopo troppi errori
  useEffect(() => {
    if (pauseMs <= 0) return;
    const id = window.setInterval(() => setPauseMs(pinPauseRemaining()), 500);
    return () => window.clearInterval(id);
  }, [pauseMs > 0]);

  const locked = pauseMs > 0;

  // Sblocco con il telefono: parte da solo una volta, poi resta il pulsante per riprovare.
  // Se non va (annullato, impronta non riconosciuta) si usa il PIN, che c'è sempre.
  // Con la cifratura attiva l'impronta non basta ad aprire i dati da zero (non dà il PIN):
  // si può usare solo quando la chiave è già in memoria, cioè dopo un blocco automatico.
  const bioAvailable = allowBiometric && !isSetup && isBiometricEnabled() && (!vaultEnabled() || vaultUnlocked());
  const bioTriedRef = useRef(false);
  const tryBiometric = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      if (await unlockWithBiometric()) onUnlockRef.current('biometric');
    } finally {
      busyRef.current = false;
    }
  };
  useEffect(() => {
    if (!bioAvailable || bioTriedRef.current) return;
    bioTriedRef.current = true;
    void tryBiometric();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleNumberClick = (num: string) => {
    if (locked || busyRef.current) return;
    if (pin.length < 6) {
      setPin(prev => prev + num);
      setError(null);
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
    setError(null);
  };

  const handleClear = () => {
    setPin('');
    setError(null);
  };

  useEffect(() => {
    if (pin.length !== 6 || busyRef.current) return;

    const run = async () => {
      busyRef.current = true;
      try {
        if (isSetup) {
          if (step === 'enter') {
            setConfirmPin(pin);
            setPin('');
            setStep('confirm');
          } else if (pin === confirmPin) {
            try {
              await savePin(pin);
            } catch (error) {
              console.error('PIN non salvato', error);
              setError('Non riesco a salvare il nuovo PIN. Riprova.');
              setPin('');
              setConfirmPin('');
              setStep('enter');
              return;
            }
            registerPinSuccess();
            onUnlockRef.current('pin', pin);
          } else {
            setError('I PIN non corrispondono. Riprova.');
            setPin('');
            setStep('enter');
          }
          return;
        }

        if (await verifyPin(pin)) {
          if (vaultEnabled() && !vaultUnlocked() && !(await unlockVaultWithPin(pin))) {
            // Il PIN è giusto ma la chiave dei dati non si apre: resta la chiave di recupero
            setPin('');
            setError('Il PIN è giusto ma non riesco ad aprire i dati. Usa la chiave di recupero.');
            return;
          }
          registerPinSuccess();
          onUnlockRef.current('pin', pin);
        } else {
          const pause = registerPinFailure();
          setPin('');
          if (pause > 0) {
            setError(null);
            setPauseMs(pause);
          } else {
            setError('PIN errato. Riprova.');
          }
        }
      } finally {
        busyRef.current = false;
      }
    };

    void run();
  }, [pin, isSetup, step, confirmPin]);

  const keyClass =
    'w-16 h-16 rounded-full bg-surface-container-low text-2xl font-bold text-on-surface hover:bg-surface-container-high active:scale-90 transition-all flex items-center justify-center mx-auto disabled:opacity-40 disabled:active:scale-100';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isSetup ? 'Imposta il PIN' : 'Inserisci il PIN'}
      className="fixed inset-0 bg-surface z-[100] flex flex-col items-center justify-center p-6 overflow-y-auto animate-in fade-in duration-500"
    >
      <AmbientBackground inside />
      <div className="w-full max-w-[320px] space-y-12 text-center">
        <div className="space-y-4 flex flex-col items-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-2">
            {isSetup ? <ShieldCheck size={32} /> : <Lock size={32} />}
          </div>
          <h2 className="text-2xl font-black text-on-surface tracking-tight">
            {isSetup
              ? (step === 'enter' ? (title ?? 'Imposta il tuo PIN') : 'Conferma il tuo PIN')
              : (title ?? 'Bentornato')}
          </h2>
          <p className="text-on-surface-variant text-sm font-medium">
            {isSetup
              ? (step === 'enter' ? (subtitle ?? 'Scegli un codice a 6 cifre per proteggere il tuo diario.') : 'Inseriscilo di nuovo per conferma.')
              : (subtitle ?? 'Inserisci il tuo codice per accedere.')}
          </p>
        </div>

        <div className="space-y-6">
          <div className="flex justify-center gap-4">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className={`w-3 h-3 rounded-full transition-all duration-200 ${
                  i < pin.length
                    ? 'bg-primary scale-125'
                    : 'bg-outline-variant'
                }`}
              />
            ))}
          </div>

          <div className="min-h-[20px]" aria-live="polite">
            {locked ? (
              <p className="text-error text-sm font-bold">
                Troppi tentativi. Riprova tra {formatPause(pauseMs)}.
              </p>
            ) : (
              error && <p className="text-error text-sm font-bold animate-bounce">{error}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              ref={num === '1' ? firstKeyRef : undefined}
              onClick={() => handleNumberClick(num)}
              disabled={locked}
              className={keyClass}
            >
              {num}
            </button>
          ))}
          <button
            onClick={handleClear}
            className="w-16 h-16 rounded-full text-on-surface-variant hover:bg-surface-container-high active:scale-90 transition-all flex items-center justify-center mx-auto"
            aria-label="Cancella tutto il codice"
          >
            <X size={24} />
          </button>
          <button
            onClick={() => handleNumberClick('0')}
            disabled={locked}
            className={keyClass}
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="w-16 h-16 rounded-full text-on-surface-variant hover:bg-surface-container-high active:scale-90 transition-all flex items-center justify-center mx-auto"
            aria-label="Cancella l'ultima cifra"
          >
            <Check size={24} className="opacity-0" /> {/* Spacer */}
            <div className="absolute">
               <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><line x1="18" y1="9" x2="12" y2="15"/><line x1="12" y1="9" x2="18" y2="15"/>
              </svg>
            </div>
          </button>
        </div>

        {bioAvailable && (
          <button
            onClick={() => void tryBiometric()}
            className="flex items-center justify-center gap-2 mx-auto text-primary font-bold text-sm min-h-[44px] px-4"
          >
            <Fingerprint size={20} />
            Sblocca con il telefono
          </button>
        )}

        {onForgot && !isSetup && vaultEnabled() && (
          <button
            type="button"
            onClick={onForgot}
            className="block mx-auto text-on-surface-variant font-medium text-sm min-h-[44px] px-4 underline underline-offset-4"
          >
            Ho dimenticato il PIN
          </button>
        )}

        {onCancel && (!isSetup || step === 'enter') && (
          <button
            onClick={onCancel}
            className="text-primary font-bold text-sm uppercase tracking-widest min-h-[44px] px-4"
          >
            Annulla
          </button>
        )}

        {isSetup && step === 'confirm' && (
          <button
            onClick={() => {
              setStep('enter');
              setPin('');
              setConfirmPin('');
            }}
            className="text-primary font-bold text-sm uppercase tracking-widest"
          >
            Annulla
          </button>
        )}
      </div>
    </div>
  );
}
