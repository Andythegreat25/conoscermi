import { ArrowLeft } from 'lucide-react';
import { AUTO_LOCK_OPTIONS } from '../../utils/pin';
import { SecurityCenter } from '../SecurityCenter';
import { SettingsGroup, SubPage, Toggle } from './ui';

interface SecurityPageProps {
  onBack: () => void;
  autoLock: number;
  onAutoLockChange: (minutes: number) => void;
  persisted: boolean | null;
  entryCount: number;
  biometricSupported: boolean;
  biometricOn: boolean;
  onToggleBiometric: () => void;
  /** Chiede il PIN attuale e poi porta a sceglierne uno nuovo. */
  onChangePin: () => void;
  encryption: 'on' | 'off' | 'unavailable';
  onEnableEncryption: () => void;
  onDisableEncryption: () => void;
  onNewRecoveryKey: () => void;
}

export function SecurityPage({
  onBack,
  autoLock,
  onAutoLockChange,
  persisted,
  entryCount,
  biometricSupported,
  biometricOn,
  onToggleBiometric,
  onChangePin,
  encryption,
  onEnableEncryption,
  onDisableEncryption,
  onNewRecoveryKey,
}: SecurityPageProps) {
  return (
    <SubPage title="Sicurezza" onBack={onBack}>
      <SecurityCenter
        autoLock={autoLock}
        persisted={persisted}
        biometric={!biometricSupported ? 'unavailable' : biometricOn ? 'on' : 'off'}
        encryption={encryption}
        entryCount={entryCount}
      />

      <SettingsGroup>
        <button
          onClick={onChangePin}
          className="w-full flex items-center justify-between gap-4 px-5 py-4 min-h-[60px] text-left text-on-surface hover:bg-surface-container-highest/50 active:bg-surface-container-highest transition-colors"
        >
          <span className="font-bold">Cambia PIN di accesso</span>
          <ArrowLeft size={20} className="rotate-180 text-outline-variant shrink-0" aria-hidden="true" />
        </button>

        <div className="px-5 py-4 space-y-3">
          <div>
            <label htmlFor="auto-lock" className="block font-bold text-on-surface">Blocco automatico</label>
            <p className="text-sm text-on-surface-variant">Chiede il PIN quando torni nell'app</p>
          </div>
          <select
            id="auto-lock"
            value={autoLock}
            onChange={e => onAutoLockChange(Number(e.target.value))}
            className="w-full bg-surface-container-highest text-on-surface font-bold text-base px-4 py-3 rounded-xl border-0 focus:ring-2 focus:ring-primary outline-none"
          >
            {AUTO_LOCK_OPTIONS.map(option => (
              <option key={option.minutes} value={option.minutes}>{option.label}</option>
            ))}
          </select>
        </div>

        {biometricSupported && (
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <p className="font-bold text-on-surface">Sblocco con il telefono</p>
              <p className="text-sm text-on-surface-variant">
                Impronta o volto al posto del PIN. Per esportare e cancellare serve sempre il PIN.
                {encryption === 'on' && ' Con la cifratura attiva, all\'apertura dell\'app serve comunque il PIN.'}
              </p>
            </div>
            <Toggle on={biometricOn} onChange={onToggleBiometric} label="Sblocco con il telefono" />
          </div>
        )}
      </SettingsGroup>

      {encryption !== 'unavailable' && (
        <div className="space-y-2">
          <p className="text-primary font-bold tracking-widest uppercase text-xs px-1">Cifratura dei dati</p>
          <SettingsGroup>
            <div className="px-5 py-4 space-y-3">
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {encryption === 'on'
                  ? 'Diario, note serali ed Echi sono cifrati su questo telefono. Si aprono con il PIN. Se perdi il PIN serve la chiave di recupero: senza, i dati non si riaprono.'
                  : 'Cifra diario, note serali, Echi e chiave di Gemini su questo telefono: chi copia i dati senza il PIN vede solo testo illeggibile. Il PIN ha 6 cifre, quindi non ferma un attacco deciso. Ti darò una chiave di recupero da conservare.'}
              </p>
              {encryption === 'off' && (
                <button
                  type="button"
                  onClick={onEnableEncryption}
                  className="w-full min-h-[48px] rounded-full bg-primary text-on-primary font-bold active:scale-95 transition-transform"
                >
                  Attiva la cifratura
                </button>
              )}
            </div>
            {encryption === 'on' && (
              <>
                <button
                  type="button"
                  onClick={onNewRecoveryKey}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 min-h-[60px] text-left text-on-surface hover:bg-surface-container-highest/50 active:bg-surface-container-highest transition-colors"
                >
                  <span>
                    <span className="block font-bold">Nuova chiave di recupero</span>
                    <span className="block text-sm text-on-surface-variant">Quella di prima smette di funzionare</span>
                  </span>
                  <ArrowLeft size={20} className="rotate-180 text-outline-variant shrink-0" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onDisableEncryption}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 min-h-[60px] text-left text-error hover:bg-error/5 active:bg-error/10 transition-colors"
                >
                  <span className="font-bold">Disattiva la cifratura</span>
                  <ArrowLeft size={20} className="rotate-180 shrink-0" aria-hidden="true" />
                </button>
              </>
            )}
          </SettingsGroup>
        </div>
      )}
    </SubPage>
  );
}
