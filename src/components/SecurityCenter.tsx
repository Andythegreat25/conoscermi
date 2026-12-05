import { useState } from 'react';
import { ShieldCheck, ShieldAlert, CheckCircle2, AlertTriangle, Minus, ChevronDown } from 'lucide-react';
import { AUTO_LOCK_OPTIONS, hasPin, isPinHashed, failedSinceUnlock } from '../utils/pin';
import { lastBackupAt, previousUnlockAt, timeAgo } from '../utils/security';

export interface SecurityInput {
  autoLock: number;
  /** true/false se il browser lo dice, null se non lo sa. */
  persisted: boolean | null;
  biometric: 'on' | 'off' | 'unavailable';
  /** Cifratura di diario ed Echi sul dispositivo. */
  encryption?: 'on' | 'off' | 'unavailable';
  entryCount: number;
}

type Level = 'ok' | 'warn' | 'info';

export interface SecurityRow {
  label: string;
  value: string;
  level: Level;
  /** Conta nel punteggio in alto. */
  counted?: boolean;
  /** Il problema in poche parole, per il menu delle Impostazioni (solo se non è in ordine). */
  short?: string;
}

const DAY_MS = 86_400_000;

/** Lo stato della sicurezza, usato dal Centro sicurezza e dal menu delle impostazioni. */
export function securitySummary({ autoLock, persisted, biometric, encryption = 'unavailable', entryCount }: SecurityInput) {
  const now = Date.now();
  const backup = lastBackupAt();
  const failed = failedSinceUnlock();
  const previous = previousUnlockAt();

  const pinRow: SecurityRow = !hasPin()
    ? { label: 'PIN di accesso', value: 'Non impostato', level: 'warn', counted: true, short: 'PIN non impostato' }
    : isPinHashed()
      ? { label: 'PIN di accesso', value: 'Attivo e protetto', level: 'ok', counted: true }
      : { label: 'PIN di accesso', value: 'Da rinnovare: cambialo per proteggerlo meglio', level: 'warn', counted: true, short: 'PIN da rinnovare' };

  const autoLockLabel = AUTO_LOCK_OPTIONS.find(o => o.minutes === autoLock)?.label ?? '';
  const lockRow: SecurityRow =
    autoLock < 0
      ? { label: 'Blocco automatico', value: 'Mai: l\'app resta aperta', level: 'warn', counted: true, short: 'Blocco automatico spento' }
      : { label: 'Blocco automatico', value: autoLockLabel, level: 'ok', counted: true };

  const storageRow: SecurityRow =
    persisted === null
      ? { label: 'Archiviazione protetta', value: 'Non disponibile su questo telefono', level: 'info' }
      : persisted
        ? { label: 'Archiviazione protetta', value: 'Sì', level: 'ok', counted: true }
        : { label: 'Archiviazione protetta', value: 'No: il browser può cancellare i dati se manca spazio', level: 'warn', counted: true, short: 'Archiviazione non protetta' };

  // Il backup conta solo quando c'è qualcosa da perdere
  const backupStale = backup === null || now - backup >= 30 * DAY_MS;
  const backupRow: SecurityRow =
    entryCount < 5
      ? { label: 'Ultimo backup', value: backup ? timeAgo(backup, now) : 'Non ancora, servirà con qualche pensiero in più', level: 'info' }
      : backup === null
        ? { label: 'Ultimo backup', value: 'Mai fatto', level: 'warn', counted: true, short: 'Backup mai fatto' }
        : backupStale
          ? { label: 'Ultimo backup', value: timeAgo(backup, now), level: 'warn', counted: true, short: 'Backup da rifare' }
          : { label: 'Ultimo backup', value: timeAgo(backup, now), level: 'ok', counted: true };

  const phoneRow: SecurityRow = {
    label: 'Sblocco con il telefono',
    value: biometric === 'on' ? 'Attivo' : biometric === 'off' ? 'Non attivo' : 'Non disponibile',
    level: 'info',
  };

  const accessRow: SecurityRow = {
    label: 'Accesso precedente',
    value: previous
      ? new Date(previous).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
      : 'Questo è il primo registrato',
    level: 'info',
  };

  const failedRow: SecurityRow = {
    label: 'PIN sbagliati dall\'ultimo accesso',
    value: String(failed),
    level: failed > 0 ? 'warn' : 'info',
  };

  // La cifratura è una scelta: se è attiva si vede il segno verde, se no resta un'informazione
  const encryptionRow: SecurityRow = {
    label: 'Cifratura dei dati',
    value: encryption === 'on' ? 'Attiva' : encryption === 'off' ? 'Non attiva' : 'Non disponibile su questo telefono',
    level: encryption === 'on' ? 'ok' : 'info',
  };

  const rows = [pinRow, lockRow, storageRow, backupRow, encryptionRow, phoneRow, accessRow, failedRow];
  const counted = rows.filter(r => r.counted);
  const okCount = counted.filter(r => r.level === 'ok').length;
  const allGood = okCount === counted.length && failed === 0;
  /** Quante cose guardare: controlli non in ordine, più i PIN sbagliati se ce ne sono. */
  const toFix = counted.length - okCount + (failed > 0 ? 1 : 0);
  /** I problemi in poche parole, nello stesso ordine delle righe: servono al menu delle Impostazioni. */
  const issues = [
    ...counted.filter(r => r.level !== 'ok').map(r => r.short ?? r.label),
    ...(failed > 0 ? ['PIN sbagliati dall\'ultimo accesso'] : []),
  ];

  return { rows, countedTotal: counted.length, okCount, allGood, toFix, issues };
}

/** La frase di stato per il menu: o "tutto in ordine" o il primo problema, con quanti altri ce ne sono. */
export function securityHeadline({ allGood, issues }: { allGood: boolean; issues: string[] }): string {
  if (allGood || issues.length === 0) return 'Tutto in ordine';
  if (issues.length === 1) return issues[0];
  return `${issues[0]} e ${issues.length - 1} ${issues.length === 2 ? 'altra cosa' : 'altre cose'}`;
}

/** La scheda del Centro sicurezza: chiusa di default, con il riepilogo sempre visibile. Un tocco la apre. */
export function SecurityCenter(props: SecurityInput) {
  const { rows, countedTotal, okCount, allGood, toFix } = securitySummary(props);
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-surface-container rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-controls="security-details"
        className="w-full flex items-center gap-3 p-6 text-left hover:bg-surface-container-highest/40 active:bg-surface-container-highest/60 transition-colors"
      >
        <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${allGood ? 'bg-secondary/15 text-secondary' : 'bg-tertiary/15 text-tertiary'}`}>
          {allGood ? <ShieldCheck size={24} /> : <ShieldAlert size={24} />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-lg text-on-surface">Centro sicurezza</h3>
          <p className="text-sm text-on-surface-variant">
            {allGood
              ? `Tutto in ordine: ${okCount} controlli su ${countedTotal}.`
              : `${toFix} ${toFix === 1 ? 'cosa da controllare' : 'cose da controllare'}. Tocca per i dettagli.`}
          </p>
        </div>
        <ChevronDown
          size={22}
          aria-hidden="true"
          className={`text-outline-variant shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div id="security-details" className="px-6 pb-6 space-y-5 animate-in fade-in slide-in-from-top-2 duration-200">
          <ul className="space-y-1" aria-label="Stato della sicurezza">
            {rows.map(row => (
              <li key={row.label} className="flex items-start gap-3 py-2.5 border-t border-outline-variant/20">
                <span className="mt-0.5 shrink-0" aria-hidden="true">
                  {row.level === 'ok' ? (
                    <CheckCircle2 size={18} className="text-secondary" />
                  ) : row.level === 'warn' ? (
                    <AlertTriangle size={18} className="text-tertiary" />
                  ) : (
                    <Minus size={18} className="text-outline" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-on-surface">{row.label}</p>
                  <p className={`text-sm tabular-nums ${row.level === 'warn' ? 'text-tertiary font-medium' : 'text-on-surface-variant'}`}>{row.value}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="text-xs text-on-surface-variant/80 leading-relaxed">
            Il diario resta su questo dispositivo. Il PIN tiene fuori chi prende il telefono per pochi minuti, ma non cifra i dati.
          </p>
        </div>
      )}
    </div>
  );
}
