import { Leaf, RefreshCw } from 'lucide-react';
import { APP_VERSION, APP_VERSION_NAME, CURRENT_BUILD, formatBuildTime } from '../../utils/updates';
import { SubPage } from './ui';

interface AboutPageProps {
  onBack: () => void;
  onCheckUpdates: () => void;
  isCheckingUpdates: boolean;
}

export function AboutPage({ onBack, onCheckUpdates, isCheckingUpdates }: AboutPageProps) {
  return (
    <SubPage title="Informazioni" onBack={onBack}>
      <div className="bg-secondary-container p-6 rounded-lg space-y-4">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-on-secondary/30 rounded-full w-fit">
          <div className="w-2 h-2 rounded-full bg-secondary animate-pulse"></div>
          <span className="text-xs font-bold text-on-secondary-container uppercase tracking-wider">Pronto offline</span>
        </div>
        <p className="text-sm text-on-secondary-container leading-relaxed">
          I tuoi dati restano con te anche quando il mondo svanisce.
        </p>
        <button
          onClick={onCheckUpdates}
          disabled={isCheckingUpdates}
          className="w-full flex items-center justify-center gap-2 bg-secondary text-on-secondary font-bold py-3 rounded-full hover:opacity-90 transition-opacity active:scale-95 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <RefreshCw size={16} className={isCheckingUpdates ? 'animate-spin' : ''} />
          {isCheckingUpdates ? 'Controllo in corso…' : 'Controlla aggiornamenti'}
        </button>
      </div>

      <div className="py-8 px-8 flex flex-col items-center text-center space-y-4">
        <div className="w-20 h-20 bg-gradient-to-br from-primary to-primary-soft rounded-3xl rotate-12 flex items-center justify-center shadow-lg">
          <Leaf className="text-on-primary" size={36} />
        </div>
        <div className="space-y-1">
          <h4 className="font-black text-xl tracking-tight">Conoscermi</h4>
          <p className="text-sm font-medium text-on-surface-variant">Versione {APP_VERSION} ({APP_VERSION_NAME})</p>
          <p className="text-xs text-on-surface-variant/70 tabular-nums">
            Build {CURRENT_BUILD.label}
            {formatBuildTime(CURRENT_BUILD.time) && ` · ${formatBuildTime(CURRENT_BUILD.time)}`}
          </p>
        </div>
        <p className="text-primary italic font-medium pt-2">"Fatto con cura per il tuo percorso."</p>
      </div>
    </SubPage>
  );
}
