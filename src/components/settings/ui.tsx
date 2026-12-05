import type { ReactNode } from 'react';
import { ArrowLeft, ChevronRight, type LucideIcon } from 'lucide-react';

/** Gruppo di righe, come nelle impostazioni di un telefono. */
export function SettingsGroup({ children }: { children: ReactNode }) {
  return <div className="bg-surface-container rounded-2xl overflow-hidden divide-y divide-outline-variant/20">{children}</div>;
}

interface SettingsRowProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  onClick: () => void;
  /** Mette in risalto la riga (per esempio un avviso). */
  attention?: boolean;
}

/** Una riga del menu: icona, titolo, frase di stato e freccia. */
export function SettingsRow({ icon: Icon, title, subtitle, onClick, attention = false }: SettingsRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-4 px-5 py-4 min-h-[64px] text-left hover:bg-surface-container-highest/50 active:bg-surface-container-highest transition-colors"
    >
      <span
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
          attention ? 'bg-tertiary/15 text-tertiary' : 'bg-primary/10 text-primary'
        }`}
      >
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-on-surface">{title}</span>
        {subtitle && (
          <span className={`block text-sm line-clamp-2 ${attention ? 'text-tertiary font-medium' : 'text-on-surface-variant'}`}>
            {subtitle}
          </span>
        )}
      </span>
      <ChevronRight size={20} className="text-outline-variant shrink-0" aria-hidden="true" />
    </button>
  );
}

interface ToggleProps {
  on: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
  /** Colore dell'interruttore acceso. */
  tone?: 'primary' | 'tertiary';
}

/** Interruttore con ruolo e stato per i lettori di schermo. */
export function Toggle({ on, onChange, label, disabled = false, tone = 'primary' }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      disabled={disabled}
      className={`w-12 h-6 rounded-full transition-colors relative shrink-0 disabled:opacity-50 ${
        on ? (tone === 'tertiary' ? 'bg-tertiary' : 'bg-primary') : 'bg-outline-variant'
      }`}
    >
      {/* left-0 esplicito: in un button un span assoluto senza posizione si centra da solo */}
      <span className={`block w-4 h-4 rounded-full bg-white absolute top-1 left-0 transition-transform ${on ? 'translate-x-7' : 'translate-x-1'}`} />
    </button>
  );
}

/**
 * Intestazione delle Impostazioni: resta ferma in alto mentre scorri. Tiene da sé lo spazio per la
 * barra di stato del telefono e si allarga fino ai bordi (la pagina ha 24 px di margine per lato).
 */
export function StickyHeader({ children }: { children: ReactNode }) {
  return (
    <div className="glass sticky top-0 z-30 -mx-6 px-6 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3 border-b border-outline-variant/20">
      {children}
    </div>
  );
}

/** Intestazione e contenitore di una pagina interna: la freccia riporta al menu. */
export function SubPage({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <div className="animate-in fade-in slide-in-from-right-8 duration-300 space-y-6 pb-6">
      <StickyHeader>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            aria-label="Torna alle impostazioni"
            className="p-2 -ml-2 text-primary hover:bg-surface-container/50 transition-colors active:scale-95 duration-200 rounded-full"
          >
            <ArrowLeft size={24} />
          </button>
          <h2 className="text-2xl font-bold text-primary">{title}</h2>
        </div>
      </StickyHeader>
      {children}
    </div>
  );
}
