import { Bell, X } from 'lucide-react';

interface ReminderBannerProps {
  onClose: () => void;
  onClick: () => void;
}

/**
 * Sta nel flusso della pagina, sopra il contenuto: lo spinge in basso invece di coprirlo.
 * Il fondo è pieno, così niente di quello che c'è sotto traspare.
 */
export function ReminderBanner({ onClose, onClick }: ReminderBannerProps) {
  return (
    <div className="mb-5 animate-in slide-in-from-top-4 fade-in duration-500">
      <div className="relative rounded-2xl border border-outline-variant/30 bg-surface shadow-[0_12px_32px_rgba(61,61,61,0.08)]">
        <button
          type="button"
          onClick={onClick}
          className="flex w-full items-start gap-4 rounded-2xl p-4 pr-12 text-left"
        >
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
            <Bell className="text-primary" size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-on-surface">Promemoria</span>
            <span className="mt-1 block text-xs leading-relaxed text-on-surface-variant">
              Non hai ancora fatto il check-in oggi. Prenditi un momento per te.
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi il promemoria"
          className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-outline transition-colors hover:text-primary"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
