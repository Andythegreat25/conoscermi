import { Moon } from 'lucide-react';
import { SubPage, Toggle } from './ui';

interface NotificationsPageProps {
  onBack: () => void;
  morningOn: boolean;
  onToggleMorning: () => void;
  morningHour: number;
  onMorningHour: (hour: number) => void;
  eveningOn: boolean;
  onToggleEvening: () => void;
  eveningHour: number;
  onEveningHour: (hour: number) => void;
  busy: boolean;
}

const MORNING_HOURS = Array.from({ length: 17 }, (_, i) => i + 7);
const EVENING_HOURS = Array.from({ length: 7 }, (_, i) => i + 18);

const selectClass =
  'bg-surface-container-highest text-on-surface font-bold text-base px-3 py-2 rounded-xl border-0 focus:ring-2 outline-none';

export function NotificationsPage({
  onBack,
  morningOn,
  onToggleMorning,
  morningHour,
  onMorningHour,
  eveningOn,
  onToggleEvening,
  eveningHour,
  onEveningHour,
  busy,
}: NotificationsPageProps) {
  return (
    <SubPage title="Notifiche" onBack={onBack}>
      <div className="bg-surface-container p-6 rounded-lg space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="pr-4">
              <p className="font-medium text-on-surface">Promemoria mattutino</p>
              <p className="text-sm text-on-surface-variant">Check-in giornaliero</p>
            </div>
            <Toggle on={morningOn} onChange={onToggleMorning} disabled={busy} label="Promemoria mattutino" />
          </div>
          {morningOn && (
            <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20">
              <p className="text-sm text-on-surface-variant">Orario</p>
              <select
                value={morningHour}
                onChange={e => onMorningHour(Number(e.target.value))}
                aria-label="Orario del promemoria mattutino"
                className={`${selectClass} focus:ring-primary`}
              >
                {MORNING_HOURS.map(h => (
                  <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="border-t border-outline-variant/20 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="pr-4 flex items-center gap-2">
              <Moon size={16} className="text-tertiary shrink-0" />
              <div>
                <p className="font-medium text-on-surface">Nota serale</p>
                <p className="text-sm text-on-surface-variant">Riflessione di fine giornata</p>
              </div>
            </div>
            <Toggle on={eveningOn} onChange={onToggleEvening} disabled={busy} tone="tertiary" label="Nota serale" />
          </div>
          {eveningOn && (
            <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20">
              <p className="text-sm text-on-surface-variant">Orario</p>
              <select
                value={eveningHour}
                onChange={e => onEveningHour(Number(e.target.value))}
                aria-label="Orario della nota serale"
                className={`${selectClass} focus:ring-tertiary`}
              >
                {EVENING_HOURS.map(h => (
                  <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-on-surface-variant/80 leading-relaxed px-1">
        Per i promemoria il servizio salva il collegamento alle notifiche del tuo telefono, l'orario scelto e il fuso orario. I tuoi pensieri non vengono inviati.
      </p>
    </SubPage>
  );
}
