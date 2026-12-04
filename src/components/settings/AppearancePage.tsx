import type { ThemePreference } from '../../types';
import { SubPage } from './ui';

export const THEME_OPTIONS: { id: ThemePreference; label: string; short: string; hint: string }[] = [
  { id: 'light', label: 'Tema chiaro', short: 'Chiaro', hint: '' },
  { id: 'dark', label: 'Tema scuro', short: 'Scuro', hint: '' },
  { id: 'system', label: 'Automatico', short: 'Automatico', hint: 'Segue le impostazioni del telefono' },
];

interface AppearancePageProps {
  onBack: () => void;
  theme: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
}

export function AppearancePage({ onBack, theme, onThemeChange }: AppearancePageProps) {
  return (
    <SubPage title="Aspetto" onBack={onBack}>
      <div className="bg-surface-container p-6 rounded-lg space-y-3">
        {THEME_OPTIONS.map(option => (
          <button
            key={option.id}
            onClick={() => onThemeChange(option.id)}
            aria-pressed={theme === option.id}
            className={`w-full flex items-center justify-between gap-4 p-4 min-h-[56px] rounded-xl transition-all text-left ${
              theme === option.id
                ? 'bg-surface-container-lowest text-on-surface border-2 border-primary shadow-sm'
                : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container-highest/50'
            }`}
          >
            <span className="min-w-0">
              <span className="block font-medium">{option.label}</span>
              {option.hint && <span className="block text-xs text-on-surface-variant font-normal">{option.hint}</span>}
            </span>
            <div className={`w-5 h-5 shrink-0 rounded-full border-2 ${theme === option.id ? 'border-primary bg-primary' : 'border-outline-variant'}`}>
              {theme === option.id && <div className="w-full h-full flex items-center justify-center"><div className="w-1.5 h-1.5 bg-on-primary rounded-full"></div></div>}
            </div>
          </button>
        ))}
      </div>
    </SubPage>
  );
}
