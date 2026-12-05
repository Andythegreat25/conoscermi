import { Search, Plus, Filter, X, Edit2, Moon, Trash2, ChevronDown, PenSquare } from 'lucide-react';
import { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { DiaryEntry, Mood } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { fold, searchWords } from '../utils/text';

interface DiaryProps {
  entries: DiaryEntry[];
  onAddEntry: () => void;
  onEditEntry: (entry: DiaryEntry) => void;
  onDeleteEntry: (id: string) => void;
}

const MOODS: Mood[] = ['Forte', 'Meglio', 'Neutro', 'Arrabbiato', 'Difficile'];

interface DayGroup {
  key: string;
  label: string;
  entries: DiaryEntry[];
}
interface MonthGroup {
  key: string;
  label: string;
  count: number;
  days: DayGroup[];
}

export function Diary({ entries, onAddEntry, onEditEntry, onDeleteEntry }: DiaryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<Mood | 'Tutti'>('Tutti');
  const [entryToDelete, setEntryToDelete] = useState<DiaryEntry | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  // Una sola voce aperta per volta: nota intera e azioni
  const [openId, setOpenId] = useState<string | null>(null);

  // Arrivo da un link che indica una voce precisa (es. la capsula del tempo della Home):
  // azzera i filtri, scorre fino a quella voce, la apre e la evidenzia per qualche secondo.
  const location = useLocation();
  const navigate = useNavigate();
  const handledFocusRef = useRef<string | null>(null);
  useEffect(() => {
    const focusId = (location.state as { focusEntryId?: string } | null)?.focusEntryId;
    if (!focusId || handledFocusRef.current === focusId) return;
    handledFocusRef.current = focusId;

    setSearchQuery('');
    setSelectedMood('Tutti');
    setOpenId(focusId);
    // Consuma lo stato: tornando indietro o ricaricando non si ripete lo scorrimento
    navigate(location.pathname, { replace: true, state: null });

    // Aspetta che la pagina sia disegnata e che App abbia riportato lo scroll in cima
    window.setTimeout(() => {
      const el = document.getElementById(`entry-${focusId}`);
      if (!el) return;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      setHighlightId(focusId);
      window.setTimeout(() => setHighlightId(null), 4000);
    }, 350);
  }, [location.state, location.pathname, navigate]);

  // La ricerca ignora maiuscole e accenti ("perche" trova "perché") e accetta più parole:
  // una voce corrisponde se le contiene tutte, in qualsiasi ordine.
  const filteredEntries = useMemo(() => {
    const words = searchWords(searchQuery);
    return entries.filter(entry => {
      const haystack = fold(`${entry.note ?? ''} ${entry.eveningNote ?? ''} ${entry.mood}`);
      const matchesSearch = words.every(word => haystack.includes(word));
      const matchesMood = selectedMood === 'Tutti' || entry.mood === selectedMood;
      return matchesSearch && matchesMood;
    });
  }, [entries, searchQuery, selectedMood]);

  // Mesi, e dentro ogni mese i giorni. Le voci arrivano già dalla più recente.
  const months = useMemo(() => {
    const result: MonthGroup[] = [];
    for (const entry of filteredEntries) {
      const when = new Date(entry.timestamp);
      const monthKey = `${when.getFullYear()}-${when.getMonth()}`;
      let month = result[result.length - 1];
      if (!month || month.key !== monthKey) {
        month = {
          key: monthKey,
          label: when.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }),
          count: 0,
          days: [],
        };
        result.push(month);
      }
      month.count += 1;
      let day = month.days[month.days.length - 1];
      if (!day || day.key !== entry.date) {
        day = {
          key: entry.date,
          label: when.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric' }),
          entries: [],
        };
        month.days.push(day);
      }
      day.entries.push(entry);
    }
    return result;
  }, [filteredEntries]);

  const getMoodColor = (mood: string) => {
    switch (mood) {
      case 'Forte': return 'bg-primary';
      case 'Meglio': return 'bg-secondary';
      case 'Neutro': return 'bg-secondary-container';
      case 'Arrabbiato': return 'bg-error';
      case 'Difficile': return 'bg-outline';
      default: return 'bg-secondary';
    }
  };

  // Colore del testo abbinato allo sfondo di ogni umore, valido in tema chiaro e scuro
  const getMoodTextColor = (mood: string) => {
    switch (mood) {
      case 'Forte': return 'text-on-primary';
      case 'Meglio': return 'text-on-secondary';
      case 'Neutro': return 'text-on-secondary-container';
      case 'Arrabbiato': return 'text-on-error';
      case 'Difficile': return 'text-surface';
      default: return 'text-on-secondary';
    }
  };

  const entryPreview = entryToDelete
    ? (entryToDelete.note || entryToDelete.eveningNote || 'Nessuna nota aggiunta.')
    : '';

  const isFiltering = searchQuery.trim() !== '' || selectedMood !== 'Tutti';
  const countLabel = entries.length === 0
    ? 'Uno spazio sicuro per i tuoi pensieri.'
    : isFiltering
      ? `${filteredEntries.length} di ${entries.length} pensieri`
      : `${entries.length} ${entries.length === 1 ? 'pensiero' : 'pensieri'}`;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-5">
        <h2 className="text-3xl font-extrabold tracking-tight text-on-surface mb-1">Il Tuo Diario</h2>
        <p className="text-on-surface-variant font-medium opacity-70 tabular-nums">{countLabel}</p>
      </div>

      {entries.length > 0 && (
        <div className="space-y-3 mb-6">
          <div className="relative group">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="text-outline" size={20} />
            </div>
            <input
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-12 pl-12 pr-12 bg-surface-container-highest border-none rounded-full focus:ring-0 focus:bg-surface-container-lowest transition-all placeholder:text-outline/60 text-on-surface"
              placeholder="Cerca nei tuoi pensieri..."
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Cancella la ricerca"
                className="absolute inset-y-0 right-1 w-11 flex items-center justify-center text-outline hover:text-primary transition-colors"
              >
                <X size={20} />
              </button>
            )}
          </div>

          {/* I filtri vanno a capo: nessuno resta nascosto fuori dallo schermo */}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtra per umore">
            <button
              type="button"
              onClick={() => setSelectedMood('Tutti')}
              aria-pressed={selectedMood === 'Tutti'}
              className={`px-3.5 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                selectedMood === 'Tutti'
                  ? 'bg-primary text-on-primary shadow-md'
                  : 'bg-surface-container-highest text-on-surface-variant'
              }`}
            >
              Tutti
            </button>
            {MOODS.map(mood => (
              <button
                key={mood}
                type="button"
                onClick={() => setSelectedMood(mood)}
                aria-pressed={selectedMood === mood}
                className={`px-3.5 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                  selectedMood === mood
                    ? `${getMoodColor(mood)} ${getMoodTextColor(mood)} shadow-md`
                    : 'bg-surface-container-highest text-on-surface-variant'
                }`}
              >
                {mood}
              </button>
            ))}
          </div>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="text-center py-14 px-6 text-on-surface-variant bg-surface-container-low rounded-xl border border-dashed border-outline-variant/30">
          <PenSquare className="mx-auto mb-4 opacity-30" size={44} />
          <p className="font-medium">Il diario è ancora vuoto.</p>
          <p className="text-sm mt-1 opacity-80">Bastano due righe per cominciare.</p>
          <button
            type="button"
            onClick={onAddEntry}
            className="mt-6 min-h-[44px] px-6 rounded-full bg-gradient-to-br from-primary to-primary-soft text-on-primary font-semibold text-sm active:scale-95 transition-transform"
          >
            Scrivi il primo pensiero
          </button>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="text-center py-16 text-on-surface-variant bg-surface-container-low rounded-xl border border-dashed border-outline-variant/30">
          <Filter className="mx-auto mb-4 opacity-20" size={48} />
          <p className="font-medium">Nessun pensiero trovato per questa ricerca.</p>
          {isFiltering && (
            <button
              type="button"
              onClick={() => { setSearchQuery(''); setSelectedMood('Tutti'); }}
              className="mt-4 min-h-[44px] px-4 text-primary font-bold text-sm underline underline-offset-4"
            >
              Resetta filtri
            </button>
          )}
        </div>
      ) : (
        <div className="relative pb-24">
          {/* Timeline vertical connector */}
          <div className="absolute left-4 top-0 bottom-0 w-px bg-outline-variant/30 z-0"></div>

          {months.map(month => (
            <section key={month.key} className="mb-2">
              {/* Il mese resta agganciato sotto la barra mentre scorri le sue voci */}
              <div
                className="sticky z-20 py-2 pointer-events-none"
                style={{ top: 'calc(env(safe-area-inset-top) + 4rem)' }}
              >
                <h3 className="glass pointer-events-auto inline-flex items-baseline gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.15em] text-on-surface">
                  {month.label}
                  <span className="text-[10px] tracking-wider text-on-surface-variant tabular-nums">
                    {month.count} {month.count === 1 ? 'pensiero' : 'pensieri'}
                  </span>
                </h3>
              </div>

              {month.days.map(day => (
                <div key={day.key} className="mt-2">
                  <div className="relative pl-10 py-2 z-10">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-outline">{day.label}</span>
                  </div>

                  <AnimatePresence initial={false}>
                    {day.entries.map((entry, i) => {
                      const open = openId === entry.id;
                      return (
                        <motion.div
                          key={entry.id}
                          id={`entry-${entry.id}`}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -24 }}
                          transition={{ duration: 0.22, delay: i * 0.05 }}
                          className="relative pl-10 z-10 mb-4 last:mb-0"
                        >
                          <div className={`absolute left-[13px] top-1 w-2.5 h-2.5 rounded-full ${getMoodColor(entry.mood)}`}></div>
                          <div
                            className={`bg-surface-container rounded-lg transition-[background-color,box-shadow] hover:bg-surface-container-high ${
                              highlightId === entry.id ? 'ring-2 ring-primary shadow-lg' : ''
                            }`}
                          >
                            {/* Un tocco sulla scheda la apre: nota intera e azioni */}
                            <button
                              type="button"
                              onClick={() => setOpenId(open ? null : entry.id)}
                              aria-expanded={open}
                              className="w-full text-left p-4 flex flex-col gap-2"
                            >
                              <span className="flex items-center justify-between gap-3">
                                <span className="flex items-baseline gap-2">
                                  <span className="text-xs font-bold uppercase tracking-widest text-secondary">{entry.mood}</span>
                                  <span className="text-xs text-on-surface-variant/60 font-medium">{entry.time}</span>
                                </span>
                                <ChevronDown
                                  size={18}
                                  className={`text-outline shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                                  aria-hidden="true"
                                />
                              </span>
                              <span className={`private-text select-text text-on-surface leading-snug whitespace-pre-line ${open ? 'block' : 'line-clamp-4'}`}>
                                {entry.note || "Nessuna nota aggiunta."}
                              </span>

                              {entry.eveningNote && (
                                <span className="block mt-1 pt-3 border-t border-outline-variant/20">
                                  <span className="flex items-center gap-1.5 mb-1">
                                    <Moon size={12} className="text-tertiary" />
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-tertiary">Sera</span>
                                  </span>
                                  <span className={`private-text select-text text-on-surface/80 leading-snug text-sm italic whitespace-pre-line ${open ? 'block' : 'line-clamp-2'}`}>
                                    {entry.eveningNote}
                                  </span>
                                </span>
                              )}
                            </button>

                            {open && (
                              <div className="flex items-center justify-end gap-1 px-2 pb-2 -mt-1 animate-in fade-in duration-200">
                                <button
                                  type="button"
                                  onClick={() => onEditEntry(entry)}
                                  className="min-h-[44px] px-4 flex items-center gap-2 rounded-full text-sm font-semibold text-primary hover:bg-surface-container-highest transition-colors active:scale-95"
                                >
                                  <Edit2 size={16} />
                                  Modifica
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEntryToDelete(entry)}
                                  className="min-h-[44px] px-4 flex items-center gap-2 rounded-full text-sm font-semibold text-error hover:bg-error-container/40 transition-colors active:scale-95"
                                >
                                  <Trash2 size={16} />
                                  Elimina
                                </button>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}

      {/* Floating Action Button (FAB) */}
      <div
        className="fixed left-0 right-0 w-full max-w-[430px] mx-auto z-40 pointer-events-none flex justify-end px-6"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 6.5rem)' }}
      >
        <button
          type="button"
          onClick={onAddEntry}
          aria-label="Scrivi un nuovo pensiero"
          className="pointer-events-auto w-14 h-14 bg-gradient-to-br from-primary to-primary-soft text-on-primary rounded-full shadow-lg flex items-center justify-center active:scale-90 transition-transform"
        >
          <Plus size={32} />
        </button>
      </div>

      <ConfirmDialog
        open={entryToDelete !== null}
        title="Eliminare questo pensiero?"
        message="Il pensiero verrà rimosso dal diario. L'azione non si può annullare."
        confirmLabel="Elimina"
        destructive
        onCancel={() => setEntryToDelete(null)}
        onConfirm={() => {
          if (entryToDelete) onDeleteEntry(entryToDelete.id);
          setEntryToDelete(null);
        }}
      >
        {entryToDelete && (
          <div className="rounded-2xl bg-surface-container p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-outline">
              {entryToDelete.date} · {entryToDelete.time}
            </p>
            <p className="mt-1 text-sm text-on-surface line-clamp-3">{entryPreview}</p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
