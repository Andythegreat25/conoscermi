import { useState } from 'react';
import type { ThemePreference } from '../../types';
import { soundEnabled, hapticEnabled, setSoundEnabled, setHapticEnabled, previewChime, buzz } from '../../utils/feedback';
import { SubPage, Toggle } from './ui';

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
  const [sound, setSound] = useState(() => soundEnabled());
  const [haptic, setHaptic] = useState(() => hapticEnabled());

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    setSoundEnabled(next);
    // Si sente subito com'è, dentro il tocco
    if (next) previewChime();
  };

  const toggleHaptic = () => {
    const next = !haptic;
    setHaptic(next);
    setHapticEnabled(next);
    if (next) buzz(30);
  };

  return (
    <SubPage title="Aspetto e suoni" onBack={onBack}>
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

      <div className="space-y-2">
        <p className="text-primary font-bold tracking-widest uppercase text-xs px-1">Conferme di salvataggio</p>
        <div className="bg-surface-container rounded-2xl overflow-hidden divide-y divide-outline-variant/20">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <p className="font-bold text-on-surface">Suono</p>
              <p className="text-sm text-on-surface-variant">Un rintocco morbido quando salvi. Su iPhone non si sente con il tasto silenzioso.</p>
            </div>
            <Toggle on={sound} onChange={toggleSound} label="Suono di conferma" />
          </div>
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <p className="font-bold text-on-surface">Vibrazione</p>
              <p className="text-sm text-on-surface-variant">Un tocco breve, dove il telefono la supporta.</p>
            </div>
            <Toggle on={haptic} onChange={toggleHaptic} label="Vibrazione di conferma" />
          </div>
        </div>
      </div>
    </SubPage>
  );
}
