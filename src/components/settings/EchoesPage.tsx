import { useEffect, useState } from 'react';
import { Eye, EyeOff, ClipboardPaste, ExternalLink, Loader2, CheckCircle2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { SubPage } from './ui';
import {
  DEFAULT_GEMINI_MODEL,
  getGeminiModel,
  setGeminiModel,
  isValidModelName,
  hasGeminiKey,
  loadGeminiKey,
  saveGeminiKey,
  removeGeminiKey,
  testGeminiKey,
  maskKey,
  geminiErrorMessage,
} from '../../utils/gemini';

const fieldClass =
  'w-full bg-surface-container-highest text-on-surface font-mono text-sm px-4 py-3 rounded-xl border-0 focus:ring-2 focus:ring-primary outline-none';

export function EchoesPage({ onBack }: { onBack: () => void }) {
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title: string; description: string } | null>(null);
  const [model, setModel] = useState(() => getGeminiModel());
  const [modelBusy, setModelBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadGeminiKey().then(key => {
      if (cancelled) return;
      setSavedKey(key);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // C'è qualcosa di salvato che non si riesce a leggere (dati cifrati chiusi o rovinati)
  const unreadable = loaded && !savedKey && hasGeminiKey();
  const showField = loaded && (!savedKey || editing);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setDraft(text.trim());
        setError(null);
      }
    } catch {
      toast.error('Non riesco a leggere gli appunti', { description: 'Incolla la chiave a mano nel campo.' });
    }
  };

  const handleSave = async () => {
    const key = draft.trim();
    if (!key) {
      setError({ title: 'Incolla la chiave', description: 'Il campo è vuoto.' });
      return;
    }
    if (/\s/.test(key)) {
      setError({ title: 'La chiave ha degli spazi', description: 'Una chiave è un testo unico, senza spazi né a capo. Ricopiala per intero.' });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await testGeminiKey(key, getGeminiModel());
      const saved = await saveGeminiKey(key);
      if (!saved) {
        setError({ title: 'Chiave non salvata', description: 'Non sono riuscito a scriverla su questo dispositivo. Controlla lo spazio disponibile.' });
        return;
      }
      setSavedKey(key);
      setDraft('');
      setShow(false);
      setEditing(false);
      toast.success('Chiave salvata', { description: 'Google l\'ha accettata. Gli Echi sono pronti.' });
    } catch (err) {
      setError(geminiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    await removeGeminiKey();
    setSavedKey(null);
    setEditing(false);
    setDraft('');
    setError(null);
    toast.success('Chiave rimossa', { description: 'Gli Echi non risponderanno finché non ne aggiungi un\'altra.' });
  };

  const handleSaveModel = async () => {
    const value = model.trim();
    if (!isValidModelName(value)) {
      toast.error('Nome del modello non valido', { description: 'Usa lettere, numeri, punti e trattini, per esempio gemini-3-flash-preview.' });
      return;
    }
    setModelBusy(true);
    try {
      if (savedKey) await testGeminiKey(savedKey, value);
      setGeminiModel(value);
      setModel(getGeminiModel());
      toast.success('Modello salvato');
    } catch (err) {
      const message = geminiErrorMessage(err);
      toast.error(message.title, { description: message.description });
    } finally {
      setModelBusy(false);
    }
  };

  const handleResetModel = () => {
    setGeminiModel(DEFAULT_GEMINI_MODEL);
    setModel(DEFAULT_GEMINI_MODEL);
    toast.success('Modello ripristinato');
  };

  return (
    <SubPage title="Echi del Cuore" onBack={onBack}>
      <div className="bg-surface-container-low p-6 rounded-lg space-y-3">
        <p className="text-on-surface text-sm leading-relaxed">
          Gli Echi usano Gemini, il servizio di Google, per scrivere come la persona della chat che importi. Serve una chiave tua: si crea gratis e resta su questo telefono.
        </p>
        <ol className="text-sm text-on-surface-variant leading-relaxed list-decimal pl-5 space-y-1">
          <li>Apri Google AI Studio e accedi con il tuo account Google.</li>
          <li>Crea una chiave API.</li>
          <li>Copiala e incollala qui sotto.</li>
        </ol>
        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 min-h-[44px] text-primary font-bold text-sm underline underline-offset-4"
        >
          Apri Google AI Studio
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      </div>

      <div className="bg-surface-container p-6 rounded-lg space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-bold text-on-surface">Chiave di Gemini</h3>
          {savedKey && !editing && (
            <span className="flex items-center gap-1.5 text-sm font-medium text-secondary">
              <CheckCircle2 size={16} aria-hidden="true" />
              Impostata
            </span>
          )}
        </div>

        {!loaded && <Loader2 className="animate-spin text-on-surface-variant" size={20} aria-label="Caricamento" />}

        {loaded && savedKey && !editing && (
          <>
            <p className="font-mono text-sm text-on-surface-variant bg-surface-container-highest rounded-xl px-4 py-3 break-all">
              {maskKey(savedKey)}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="flex-1 min-h-[48px] rounded-full bg-surface-container-highest text-primary font-bold text-sm active:scale-95 transition-transform"
              >
                Cambia chiave
              </button>
              <button
                type="button"
                onClick={() => void handleRemove()}
                className="flex-1 min-h-[48px] rounded-full bg-surface-container-highest text-error font-bold text-sm active:scale-95 transition-transform flex items-center justify-center gap-2"
              >
                <Trash2 size={16} aria-hidden="true" />
                Rimuovi
              </button>
            </div>
          </>
        )}

        {unreadable && (
          <p className="text-sm text-error leading-relaxed">
            C'è una chiave salvata che non riesco a leggere. Incollane una nuova per sostituirla.
          </p>
        )}

        {showField && (
          <div className="space-y-3">
            <div className="relative">
              <input
                type={show ? 'text' : 'password'}
                value={draft}
                onChange={e => {
                  setDraft(e.target.value);
                  setError(null);
                }}
                onKeyDown={e => e.key === 'Enter' && !busy && void handleSave()}
                placeholder="Incolla la chiave"
                aria-label="Chiave di Gemini"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={`${fieldClass} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShow(s => !s)}
                aria-label={show ? 'Nascondi la chiave' : 'Mostra la chiave'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-on-surface-variant"
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && (
              <div role="alert" className="text-sm leading-relaxed">
                <p className="font-bold text-error">{error.title}</p>
                <p className="text-on-surface-variant">{error.description}</p>
              </div>
            )}

            <div className="flex gap-3">
              {typeof navigator !== 'undefined' && !!navigator.clipboard?.readText && (
                <button
                  type="button"
                  onClick={() => void handlePaste()}
                  className="min-h-[48px] px-5 rounded-full bg-surface-container-highest text-primary font-bold text-sm active:scale-95 transition-transform flex items-center gap-2"
                >
                  <ClipboardPaste size={16} aria-hidden="true" />
                  Incolla
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={busy || !draft.trim()}
                className="flex-1 min-h-[48px] rounded-full bg-primary text-on-primary font-bold text-sm active:scale-95 transition-transform disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
              >
                {busy && <Loader2 className="animate-spin" size={16} aria-hidden="true" />}
                {busy ? 'Controllo…' : 'Salva e controlla'}
              </button>
            </div>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setDraft('');
                  setError(null);
                }}
                className="w-full min-h-[44px] text-sm font-bold text-on-surface-variant"
              >
                Annulla
              </button>
            )}
          </div>
        )}
      </div>

      <div className="bg-surface-container-low p-6 rounded-lg space-y-3">
        <h3 className="font-bold text-on-surface">Dove va la chiave</h3>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          La chiave resta su questo dispositivo, e con la cifratura attiva viene cifrata insieme al diario. I messaggi dell'eco vanno direttamente a Google, senza passare da nessun servizio dell'app. Il diario non viene mai inviato.
        </p>
        <p className="text-sm text-on-surface-variant leading-relaxed">
          Con il piano gratuito Google può usare i contenuti inviati per migliorare i suoi prodotti. Controlla le condizioni del tuo piano prima di importare chat molto personali.
        </p>
      </div>

      <details className="bg-surface-container p-6 rounded-lg group">
        <summary className="font-bold text-on-surface cursor-pointer min-h-[24px] list-none flex items-center justify-between">
          Avanzate
          <span className="text-xs font-medium text-on-surface-variant group-open:hidden">Modello</span>
        </summary>
        <div className="space-y-3 pt-4">
          <label htmlFor="gemini-model" className="block text-sm text-on-surface-variant">
            Modello di Gemini. Cambialo solo se Google ritira quello predefinito.
          </label>
          <input
            id="gemini-model"
            type="text"
            value={model}
            onChange={e => setModel(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={fieldClass}
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleResetModel}
              className="min-h-[48px] px-5 rounded-full bg-surface-container-highest text-on-surface-variant font-bold text-sm active:scale-95 transition-transform"
            >
              Ripristina
            </button>
            <button
              type="button"
              onClick={() => void handleSaveModel()}
              disabled={modelBusy}
              className="flex-1 min-h-[48px] rounded-full bg-surface-container-highest text-primary font-bold text-sm active:scale-95 transition-transform disabled:opacity-50"
            >
              {modelBusy ? 'Controllo…' : 'Salva modello'}
            </button>
          </div>
        </div>
      </details>
    </SubPage>
  );
}
