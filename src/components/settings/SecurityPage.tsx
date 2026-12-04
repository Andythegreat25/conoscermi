import { ArrowLeft } from 'lucide-react';
import { AUTO_LOCK_OPTIONS } from '../../utils/pin';
import { SecurityCenter } from '../SecurityCenter';
import { SubPage, Toggle } from './ui';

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
}: SecurityPageProps) {
  return (
    <SubPage title="Sicurezza" onBack={onBack}>
      <SecurityCenter
        autoLock={autoLock}
        persisted={persisted}
        biometric={!biometricSupported ? 'unavailable' : biometricOn ? 'on' : 'off'}
        entryCount={entryCount}
      />

      <div className="bg-surface-container p-6 rounded-lg space-y-4">
        <button
          onClick={onChangePin}
          className="w-full flex items-center justify-between p-4 rounded-xl bg-surface-container-lowest text-on-surface hover:bg-surface-container-highest transition-colors"
        >
          <span className="font-medium">Cambia PIN di accesso</span>
          <ArrowLeft size={20} className="rotate-180 text-outline-variant" />
        </button>

        <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-surface-container-lowest">
          <div className="min-w-0">
            <p className="font-medium text-on-surface">Blocco automatico</p>
            <p className="text-sm text-on-surface-variant">Chiede il PIN quando torni nell'app</p>
          </div>
          <select
            value={autoLock}
            onChange={e => onAutoLockChange(Number(e.target.value))}
            aria-label="Blocco automatico"
            className="bg-surface-container-highest text-on-surface font-bold text-base px-3 py-2 rounded-xl border-0 focus:ring-2 focus:ring-primary outline-none shrink-0"
          >
            {AUTO_LOCK_OPTIONS.map(option => (
              <option key={option.minutes} value={option.minutes}>{option.label}</option>
            ))}
          </select>
        </div>

        {biometricSupported && (
          <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-surface-container-lowest">
            <div className="min-w-0">
              <p className="font-medium text-on-surface">Sblocco con il telefono</p>
              <p className="text-sm text-on-surface-variant">Impronta o volto al posto del PIN. Per esportare e cancellare serve sempre il PIN.</p>
            </div>
            <Toggle on={biometricOn} onChange={onToggleBiometric} label="Sblocco con il telefono" />
          </div>
        )}
      </div>
    </SubPage>
  );
}
