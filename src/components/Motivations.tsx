import {
  Heart, Zap, Leaf, Sun, Pin, Quote as QuoteIcon, X, Mountain, Sunrise, Share2, Copy, Trash2, PenSquare,
  type LucideIcon,
} from 'lucide-react';
import { Fragment, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from './ConfirmDialog';
import {
  CATEGORIES,
  CUSTOM_CATEGORY,
  CUSTOM_QUOTE_MAX_LENGTH,
  QUOTES,
  addCustomQuote,
  getCustomQuotes,
  getFavorites,
  moreQuotesForToday,
  quoteOfTheDay,
  saveCustomQuotes,
  saveFavorites,
  type CustomQuote,
  type Quote,
} from '../utils/quotes';

const TAB_ALL = 'Tutte';
const TAB_FAVORITES = 'Preferiti';
const TABS = [TAB_ALL, TAB_FAVORITES, CUSTOM_CATEGORY, ...CATEGORIES];

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'Pace interiore': Leaf,
  'Forza': Zap,
  'Pazienza': Pin,
  'Coraggio': Mountain,
  'Consapevolezza': Sun,
  'Speranza': Sunrise,
  'Amore proprio': Heart,
  'Crescita': Leaf,
  [CUSTOM_CATEGORY]: PenSquare,
};

// Dove c'è il menu di condivisione del telefono si usa quello, altrimenti si copia il testo
const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

async function shareQuote(text: string) {
  const message = `“${text}”`;
  if (canShare) {
    try {
      await navigator.share({ text: message });
      return;
    } catch (error) {
      if ((error as DOMException).name === 'AbortError') return; // hai chiuso il menu: va bene così
    }
  }
  try {
    await navigator.clipboard.writeText(message);
    toast.success('Frase copiata');
  } catch {
    toast.error('Non riesco a copiare la frase');
  }
}

interface QuoteCardProps {
  quote: Quote;
  favorite: boolean;
  showCategory?: boolean;
  onToggleFavorite: (id: string) => void;
  onDelete?: () => void;
}

function QuoteCard({ quote, favorite, showCategory = true, onToggleFavorite, onDelete }: QuoteCardProps) {
  const Icon = CATEGORY_ICONS[quote.category] ?? QuoteIcon;
  return (
    <article className="bg-surface-container-low rounded-lg p-5">
      <p className="text-on-surface font-bold text-lg leading-snug">{quote.text}</p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 min-w-0 text-primary/70">
          {showCategory && (
            <>
              <Icon size={16} className="shrink-0" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-widest truncate">{quote.category}</span>
            </>
          )}
        </span>
        <span className="flex items-center -mr-2 -mb-2 shrink-0">
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Elimina la frase"
              className="w-11 h-11 flex items-center justify-center rounded-full text-outline hover:text-error transition-colors active:scale-90"
            >
              <Trash2 size={19} />
            </button>
          )}
          <button
            type="button"
            onClick={() => void shareQuote(quote.text)}
            aria-label={canShare ? 'Condividi la frase' : 'Copia la frase'}
            className="w-11 h-11 flex items-center justify-center rounded-full text-outline hover:text-primary transition-colors active:scale-90"
          >
            {canShare ? <Share2 size={19} /> : <Copy size={19} />}
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(quote.id)}
            aria-label={favorite ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}
            aria-pressed={favorite}
            className={`w-11 h-11 flex items-center justify-center rounded-full transition-colors active:scale-90 ${
              favorite ? 'text-primary' : 'text-outline hover:text-primary'
            }`}
          >
            <Heart size={20} fill={favorite ? 'currentColor' : 'none'} />
          </button>
        </span>
      </div>
    </article>
  );
}

interface MotivationsProps {
  onClose?: () => void;
}

export function Motivations({ onClose }: MotivationsProps) {
  const [activeTab, setActiveTab] = useState<string>(TAB_ALL);
  const [favorites, setFavorites] = useState<string[]>(getFavorites);
  const [custom, setCustom] = useState<CustomQuote[]>(getCustomQuotes);
  const [draft, setDraft] = useState('');
  const [toDelete, setToDelete] = useState<CustomQuote | null>(null);

  // Le frasi dell'archivio e quelle personali, trattate allo stesso modo
  const customAsQuotes = useMemo<Quote[]>(
    () => custom.map(q => ({ id: q.id, text: q.text, category: CUSTOM_CATEGORY })),
    [custom],
  );
  const everyQuote = useMemo(() => [...customAsQuotes, ...QUOTES], [customAsQuotes]);

  const today = useMemo(() => quoteOfTheDay(), []);
  const more = useMemo(() => moreQuotesForToday(4), []);

  const toggleFavorite = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter(f => f !== id) : [id, ...favorites];
    setFavorites(next);
    saveFavorites(next);
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const next = addCustomQuote(draft);
    if (!next) return;
    setCustom(next);
    setDraft('');
    toast.success('Frase aggiunta');
  };

  const handleDelete = (quote: CustomQuote) => {
    const next = custom.filter(q => q.id !== quote.id);
    setCustom(next);
    saveCustomQuotes(next);
    if (favorites.includes(quote.id)) {
      const nextFavs = favorites.filter(f => f !== quote.id);
      setFavorites(nextFavs);
      saveFavorites(nextFavs);
    }
  };

  const listFor = (tab: string): Quote[] => {
    if (tab === TAB_FAVORITES) {
      const byId = new Map(everyQuote.map(q => [q.id, q]));
      return favorites.map(id => byId.get(id)).filter((q): q is Quote => !!q);
    }
    if (tab === CUSTOM_CATEGORY) return customAsQuotes;
    return QUOTES.filter(q => q.category === tab);
  };

  const list = activeTab === TAB_ALL ? [] : listFor(activeTab);
  const customById = new Map(custom.map(q => [q.id, q]));
  const TodayIcon = CATEGORY_ICONS[today.category] ?? QuoteIcon;

  const tabBadge = (tab: string) =>
    tab === TAB_FAVORITES ? favorites.length : tab === CUSTOM_CATEGORY ? custom.length : 0;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pb-6">
      <section className="mb-6 flex justify-between items-start gap-4">
        <div>
          <h2 className="text-4xl font-extrabold tracking-tight text-primary mb-2">Motivazioni</h2>
          <p className="text-on-surface-variant font-medium leading-relaxed">
            Poche parole per ritrovare calma e forza quando ne hai bisogno.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest transition-colors"
          >
            <X size={24} />
          </button>
        )}
      </section>

      {/* Le categorie scorrono di lato; la dissolvenza a destra dice che ce ne sono altre */}
      <div
        className="flex gap-2 overflow-x-auto hide-scrollbar mb-6 -mx-6 px-6"
        role="tablist"
        aria-label="Categorie"
        style={{
          maskImage: 'linear-gradient(to right, black calc(100% - 2.5rem), transparent)',
          WebkitMaskImage: 'linear-gradient(to right, black calc(100% - 2.5rem), transparent)',
        }}
      >
        {TABS.map(tab => {
          const active = activeTab === tab;
          const badge = tabBadge(tab);
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={(e) => {
                setActiveTab(tab);
                e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
              }}
              className={`px-5 min-h-[44px] rounded-full font-semibold text-sm transition-colors duration-200 shrink-0 flex items-center gap-2 ${
                active
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'bg-surface-container-high text-on-surface-variant hover:bg-surface-container-highest'
              }`}
            >
              {tab === TAB_FAVORITES && <Heart size={14} fill={active ? 'currentColor' : 'none'} />}
              {tab === CUSTOM_CATEGORY && <PenSquare size={14} />}
              {tab}
              {badge > 0 && <span className="text-xs opacity-70 tabular-nums">{badge}</span>}
            </button>
          );
        })}
      </div>

      {activeTab === TAB_ALL ? (
        <div className="space-y-5">
          {/* La frase di oggi: la stessa che si vede in Home */}
          <section
            aria-label="Frase di oggi"
            className="relative rounded-lg overflow-hidden bg-gradient-to-br from-primary to-primary-soft p-7 space-y-5 shadow-[0_12px_32px_rgba(140,78,55,0.15)]"
          >
            <div className="flex items-center justify-between text-on-primary/80">
              <span className="text-xs font-bold uppercase tracking-widest">Frase di oggi</span>
              <QuoteIcon size={28} className="text-on-primary/40" aria-hidden="true" />
            </div>
            <p className="text-on-primary text-2xl font-bold leading-snug">{today.text}</p>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 min-w-0 text-on-primary/80">
                <TodayIcon size={16} className="shrink-0" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-widest truncate">{today.category}</span>
              </span>
              <span className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void shareQuote(today.text)}
                  aria-label={canShare ? 'Condividi la frase' : 'Copia la frase'}
                  className="w-11 h-11 rounded-full bg-on-primary/20 text-on-primary backdrop-blur-md flex items-center justify-center active:scale-90 transition-transform"
                >
                  {canShare ? <Share2 size={19} /> : <Copy size={19} />}
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(today.id)}
                  aria-label={favorites.includes(today.id) ? 'Togli dai preferiti' : 'Aggiungi ai preferiti'}
                  aria-pressed={favorites.includes(today.id)}
                  className={`w-11 h-11 rounded-full backdrop-blur-md flex items-center justify-center active:scale-90 transition-[transform,background-color] ${
                    favorites.includes(today.id) ? 'bg-on-primary text-primary' : 'bg-on-primary/20 text-on-primary'
                  }`}
                >
                  <Heart size={20} fill={favorites.includes(today.id) ? 'currentColor' : 'none'} />
                </button>
              </span>
            </div>
          </section>

          <h3 className="pt-1 px-1 text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant">Altre per oggi</h3>
          {more.map(q => (
            <Fragment key={q.id}>
              <QuoteCard quote={q} favorite={favorites.includes(q.id)} onToggleFavorite={toggleFavorite} />
            </Fragment>
          ))}

          <section className="bg-primary-container/20 border border-primary/10 rounded-lg p-5 flex flex-wrap items-center gap-x-4 gap-y-3">
            <span className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <PenSquare size={20} />
            </span>
            <p className="flex-1 basis-40 text-sm text-on-surface leading-snug">Hai una frase che ti fa bene? Tienila qui con le altre.</p>
            <button
              type="button"
              onClick={() => setActiveTab(CUSTOM_CATEGORY)}
              className="min-h-[44px] px-4 rounded-full bg-primary text-on-primary font-semibold text-sm active:scale-95 transition-transform shrink-0"
            >
              Scrivila
            </button>
          </section>
        </div>
      ) : (
        <div className="space-y-4 animate-in fade-in duration-300">
          {activeTab === CUSTOM_CATEGORY && (
            <form onSubmit={handleAdd} className="bg-surface-container rounded-lg p-4 space-y-3">
              <label htmlFor="custom-quote" className="sr-only">Scrivi una frase tua</label>
              <textarea
                id="custom-quote"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={CUSTOM_QUOTE_MAX_LENGTH}
                rows={3}
                placeholder="Una frase che ti fa bene: tua, di una persona cara, di un libro..."
                className="w-full bg-surface-container-highest border-0 rounded-2xl p-4 text-on-surface placeholder:text-on-surface-variant/50 focus:ring-0 focus:bg-surface-container-lowest transition-all resize-none"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-on-surface-variant font-medium tabular-nums">
                  {draft.length}/{CUSTOM_QUOTE_MAX_LENGTH}
                </span>
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  className="min-h-[44px] px-6 rounded-full bg-primary text-on-primary font-semibold text-sm active:scale-95 transition-transform disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:active:scale-100"
                >
                  Aggiungi
                </button>
              </div>
            </form>
          )}

          {list.length === 0 ? (
            <div className="py-14 text-center space-y-4">
              <div className="w-16 h-16 bg-surface-container rounded-full flex items-center justify-center mx-auto text-outline-variant">
                {activeTab === CUSTOM_CATEGORY ? <PenSquare size={30} /> : <Heart size={32} />}
              </div>
              <p className="text-on-surface-variant font-medium px-6">
                {activeTab === TAB_FAVORITES
                  ? 'Tocca il cuore su una frase per ritrovarla qui.'
                  : activeTab === CUSTOM_CATEGORY
                    ? 'Le frasi che scrivi tu compariranno qui.'
                    : 'Nessuna frase in questa categoria.'}
              </p>
            </div>
          ) : (
            list.map(q => {
              const mine = customById.get(q.id);
              return (
                <Fragment key={q.id}>
                  <QuoteCard
                    quote={q}
                    favorite={favorites.includes(q.id)}
                    showCategory={activeTab === TAB_ALL || activeTab === TAB_FAVORITES}
                    onToggleFavorite={toggleFavorite}
                    onDelete={mine ? () => setToDelete(mine) : undefined}
                  />
                </Fragment>
              );
            })
          )}
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminare questa frase?"
        message="La frase sparirà dalle tue e dai preferiti. L'azione non si può annullare."
        confirmLabel="Elimina"
        destructive
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) handleDelete(toDelete);
          setToDelete(null);
        }}
      >
        {toDelete && (
          <div className="rounded-2xl bg-surface-container p-4">
            <p className="text-sm text-on-surface line-clamp-4">{toDelete.text}</p>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
