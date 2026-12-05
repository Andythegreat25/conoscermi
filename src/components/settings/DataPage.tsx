import { useRef, type ChangeEvent } from 'react';
import { Download, Upload, Trash2, FileText, RefreshCw } from 'lucide-react';
import { SubPage } from './ui';

export interface StorageBreakdown {
  total: string;
  diary: string;
  avatar: string;
  settings: string;
  entryCount: number;
}

interface DataPageProps {
  onBack: () => void;
  storage: StorageBreakdown | null;
  persisted: boolean | null;
  isExportingPDF: boolean;
  onExportPDF: () => void;
  onExportJson: () => void;
  onImport: (e: ChangeEvent<HTMLInputElement>) => void;
  onClearAll: () => void;
}

export function DataPage({
  onBack,
  storage,
  persisted,
  isExportingPDF,
  onExportPDF,
  onExportJson,
  onImport,
  onClearAll,
}: DataPageProps) {
  const importInputRef = useRef<HTMLInputElement>(null);

  return (
    <SubPage title="Dati e backup" onBack={onBack}>
      <div className="bg-surface-container-low p-6 rounded-lg space-y-5">
        <p className="text-on-surface-variant text-sm leading-relaxed">
          Diario, umore e note restano su questo dispositivo e non vengono mai inviati a nessuno.
          Due funzioni usano un servizio esterno, ma solo se le attivi. I promemoria salvano su
          un nostro servizio il collegamento per le notifiche, l'orario scelto e il fuso orario.
          Gli Echi del Cuore, se aggiungi una tua chiave di Gemini, inviano a Google il nome, alcuni
          messaggi di esempio della chat importata e quello che scrivi nella chat, direttamente dal
          telefono e senza passare da un nostro servizio.
        </p>

        <div className="bg-surface-container-highest px-6 py-4 rounded-2xl">
          <div className="flex flex-col items-end mb-3">
            <span className="text-xs uppercase font-bold tracking-tighter text-on-surface-variant">Utilizzo totale</span>
            <span className="text-2xl font-black text-primary tabular-nums">{storage?.total ?? '...'}</span>
          </div>
          {storage && (
            <div className="space-y-2 border-t border-outline-variant/20 pt-3">
              <div className="flex justify-between text-xs text-on-surface-variant">
                <span>📓 Diario ({storage.entryCount} voci)</span>
                <span className="font-bold tabular-nums">{storage.diary}</span>
              </div>
              {parseFloat(storage.avatar) > 0.1 && (
                <div className="flex justify-between text-xs text-on-surface-variant">
                  <span>🖼️ Foto profilo</span>
                  <span className="font-bold tabular-nums">{storage.avatar}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-on-surface-variant">
                <span>⚙️ Impostazioni</span>
                <span className="font-bold tabular-nums">{storage.settings}</span>
              </div>
              <div className="flex justify-between text-xs text-on-surface-variant">
                <span>🔒 Archiviazione protetta</span>
                <span className={`font-bold ${persisted === false ? 'text-tertiary' : ''}`}>
                  {persisted === null ? 'Non disponibile' : persisted ? 'Sì' : 'No'}
                </span>
              </div>
              {/* Cosa vuol dire il "Sì" o il "No": senza spiegazione non si capisce se è un problema */}
              <p className={`text-xs leading-relaxed ${persisted === true ? 'text-on-surface-variant/80' : 'text-tertiary'}`}>
                {persisted === true
                  ? 'Il browser non cancella i dati dell\'app per liberare spazio.'
                  : persisted === false
                    ? 'Se il telefono resta senza spazio, il browser può cancellare diario e impostazioni. Fai ogni tanto un backup con "Esporta dati (JSON)".'
                    : 'Questo telefono non lo dice, quindi non posso garantire che i dati restino. Fai ogni tanto un backup con "Esporta dati (JSON)".'}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <button
          onClick={onExportPDF}
          disabled={isExportingPDF}
          className="flex items-center justify-center gap-3 bg-primary text-on-primary font-bold py-4 px-6 rounded-full hover:opacity-90 transition-all active:scale-95 disabled:opacity-50"
        >
          {isExportingPDF ? <RefreshCw size={20} className="animate-spin" /> : <FileText size={20} />}
          Esporta diario (PDF)
        </button>
        <button
          onClick={onExportJson}
          className="flex items-center justify-center gap-3 bg-surface-container-highest text-primary font-bold py-4 px-6 rounded-full hover:bg-outline-variant/20 transition-all active:scale-95"
        >
          <Download size={20} />
          Esporta dati (JSON)
        </button>
        <button
          onClick={() => importInputRef.current?.click()}
          className="flex items-center justify-center gap-3 bg-surface-container-highest text-primary font-bold py-4 px-6 rounded-full hover:bg-outline-variant/20 transition-all active:scale-95"
        >
          <Upload size={20} />
          Importa backup (JSON)
        </button>
        <input
          type="file"
          ref={importInputRef}
          onChange={onImport}
          accept="application/json,.json"
          className="hidden"
        />
      </div>

      {/* Zona delicata, staccata dal resto */}
      <div className="pt-6 mt-2 border-t border-outline-variant/30 space-y-3">
        <button
          onClick={onClearAll}
          className="w-full flex items-center justify-center gap-3 bg-error-container text-error font-bold py-4 px-6 rounded-full hover:bg-error/10 transition-all active:scale-95"
        >
          <Trash2 size={20} />
          Cancella tutto
        </button>
        <p className="text-center text-xs text-on-surface-variant/60 font-medium">
          "Cancella tutto" elimina diario, impostazioni, PIN, chat degli Echi, preferiti e notifiche, anche dal servizio online. È permanente e non può essere annullata.
        </p>
      </div>
    </SubPage>
  );
}
