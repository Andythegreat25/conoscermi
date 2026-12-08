import { useState, useEffect, useRef, useMemo, lazy, Suspense, Fragment } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { TopBar } from './components/TopBar';
import { AmbientBackground } from './components/AmbientBackground';
import { PageSkeleton, type SkeletonKind } from './components/Skeletons';
import { BottomNav, Tab } from './components/BottomNav';
import { Home } from './components/Home';
import { CheckIn } from './components/CheckIn';
import { Diary } from './components/Diary';
// Le schermate usate meno si caricano quando servono: l'app parte con meno codice da leggere.
// I file restano comunque nel service worker, quindi funzionano anche offline.
const Journey = lazy(() => import('./components/Journey').then(m => ({ default: m.Journey })));
const Echoes = lazy(() => import('./components/Echoes').then(m => ({ default: m.Echoes })));
const Motivations = lazy(() => import('./components/Motivations').then(m => ({ default: m.Motivations })));
const Settings = lazy(() => import('./components/Settings').then(m => ({ default: m.Settings })));
const Breathing = lazy(() => import('./components/Breathing').then(m => ({ default: m.Breathing })));
import type { SettingsPageId } from './components/Settings';
import { ReminderBanner } from './components/ReminderBanner';
import { PageTransition } from './components/PageTransition';
import { PinLock } from './components/PinLock';
import { SplashScreen } from './components/SplashScreen';
import { QuickJournal } from './components/QuickJournal';
import { EveningNote } from './components/EveningNote';
import { DiaryEntry, ThemePreference } from './types';
import { Toaster, toast } from 'sonner';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw } from 'lucide-react';
import { saveReminderSettings, saveEveningReminderSettings } from './utils/db';
import { hasCheckedInToday, streakDetails } from './utils/streak';
import { importQuoteData, quoteForMood } from './utils/quotes';
import { claimAward, dedicationFor, getWeeklyGoal } from './utils/goal';
import { playSaveChime, playAwardChime, buzz } from './utils/feedback';
import { vaultEnabled, vaultUnlocked, readPrivate, writePrivate } from './utils/vault';
import { RecoveryReset } from './components/RecoveryReset';
import { SaveReceipt } from './components/SaveReceipt';
import { GoalAward } from './components/GoalAward';
import { parseBackup, mergeEntries } from './utils/backup';
import { hasPin as readHasPin, getAutoLockMinutes } from './utils/pin';
import { recordUnlock } from './utils/security';
import { safeSetItem, requestPersistentStorage, getBackupReminder, snoozeBackupReminder } from './utils/storage';
import { resizeImageToDataUrl } from './utils/image';
import { getProfileName, setProfileName } from './utils/profile';
import {
  CURRENT_BUILD,
  UPDATES_ENABLED,
  fetchLatestBuild,
  hardUpdate,
  markUpdateAttempt,
  shouldAttemptUpdate,
} from './utils/updates';
import { localDateKey, recordReminderActivity, syncPushPreferences } from './utils/push';

export default function App() {
  const swRegistrationRef = useRef<ServiceWorkerRegistration | null>(null);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      if (r) {
        swRegistrationRef.current = r;
        setInterval(() => {
          r.update();
        }, 15 * 60 * 1000);
        // Su telefono i timer in background si fermano: controlla anche quando l'app torna in primo piano.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') r.update().catch(() => {});
        });
      }
    },
  });

  useEffect(() => {
    if (offlineReady) {
      toast.success('App pronta per l\'uso offline', {
        description: 'L\'app è stata salvata sul tuo dispositivo.',
        duration: 5000,
      });
      setOfflineReady(false);
    }
  }, [offlineReady, setOfflineReady]);

  const [isUnlocked, setIsUnlocked] = useState(false);
  // Vero dopo il primo sblocco della sessione. Dopo un blocco automatico la schermata del PIN
  // si sovrappone all'app senza smontarla, così una bozza a metà non va persa.
  const [sessionStarted, setSessionStarted] = useState(false);
  const [hasPin, setHasPin] = useState<boolean | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  const navigate = useNavigate();
  const location = useLocation();
  const currentTab = (location.pathname === '/' ? 'home' : location.pathname.substring(1)) as Tab;

  const [showSettings, setShowSettings] = useState(false);
  // Pagina delle Impostazioni da aprire subito (l'avviso negli Echi porta alla chiave di Gemini)
  const [settingsStart, setSettingsStart] = useState<SettingsPageId>('main');
  const openSettings = (page: SettingsPageId = 'main') => {
    setSettingsStart(page);
    setShowSettings(true);
  };
  const [showMotivations, setShowMotivations] = useState(false);
  const [showQuickJournal, setShowQuickJournal] = useState(false);
  const [showEveningNote, setShowEveningNote] = useState(false);
  const [showBreathing, setShowBreathing] = useState(false);

  // Il diario si salva solo dopo essere stato letto. Se non si riesce a leggerlo, non si tocca.
  const [entriesLoaded, setEntriesLoaded] = useState(false);
  const [entriesError, setEntriesError] = useState(false);
  // "Ho dimenticato il PIN": schermata con la chiave di recupero
  const [recovering, setRecovering] = useState(false);

  // Conferma di salvataggio e premio dell'obiettivo settimanale
  const [receipt, setReceipt] = useState<{ id: number; title: string; subtitle?: string; quote?: string } | null>(null);
  const [award, setAward] = useState<{ number: number; goal: number; dedication: string } | null>(null);
  const showReceipt = (title: string, subtitle?: string, quote?: string) => {
    setReceipt({ id: Date.now(), title, subtitle, quote });
    playSaveChime();
    buzz(30);
  };

  // Modalità riservata: i testi dei pensieri si sfocano, si leggono toccandoli.
  // Utile se guardi l'app con qualcuno vicino. Il blur lo fa il CSS sulla classe "private-text".
  const [privacyMode, setPrivacyMode] = useState(() => {
    try {
      return localStorage.getItem('privacy_mode') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    document.documentElement.toggleAttribute('data-privacy', privacyMode);
    document.querySelectorAll('[data-reveal]').forEach(el => el.removeAttribute('data-reveal'));
    safeSetItem('privacy_mode', privacyMode ? '1' : '0');
  }, [privacyMode]);
  useEffect(() => {
    if (!privacyMode) return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('.private-text');
      if (el) el.toggleAttribute('data-reveal');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [privacyMode]);
  const togglePrivacy = () => {
    const next = !privacyMode;
    setPrivacyMode(next);
    toast.message(next ? 'Modalità riservata attiva' : 'Modalità riservata disattivata', {
      id: 'privacy-mode',
      description: next ? 'I testi sono sfocati. Tocca un pensiero per leggerlo.' : undefined,
      duration: 3000,
    });
  };

  const [editingEntry, setEditingEntry] = useState<DiaryEntry | null>(null);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(9);
  const [eveningReminderEnabled, setEveningReminderEnabled] = useState(false);
  const [eveningReminderHour, setEveningReminderHour] = useState(21);
  const [dismissedDate, setDismissedDate] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemePreference>('light');
  // Con il tema "Automatico" l'app segue il telefono, anche mentre è aperta (per esempio al tramonto)
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches,
  );
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!query) return;
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  const isDark = theme === 'dark' || (theme === 'system' && systemDark);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [profileName, setProfileNameState] = useState(() => getProfileName());
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Una foto profilo salvata prima del ridimensionamento può pesare megabyte e portare via spazio
  // al diario: alla prima apertura la si riduce una volta sola.
  const avatarCheckedRef = useRef(false);
  useEffect(() => {
    if (!avatarUrl || avatarCheckedRef.current) return;
    avatarCheckedRef.current = true;
    if (avatarUrl.length <= 200_000) return;
    resizeImageToDataUrl(avatarUrl)
      .then((small) => handleAvatarChange(small))
      .catch((error) => console.warn('Foto profilo non ridotta', error));
  }, [avatarUrl]);

  // Chiede al browser di proteggere i dati dell'app dalla pulizia automatica
  useEffect(() => {
    if (isUnlocked) void requestPersistentStorage();
  }, [isUnlocked]);

  // Promemoria di backup: dopo un mese senza esportare, con abbastanza voci da perdere
  const [backupTick, setBackupTick] = useState(0);
  const backupReminder = useMemo(
    () => getBackupReminder(entries.length),
    // Si ricalcola a ogni cambio di schermata, per esempio al ritorno dalle Impostazioni
    // dove puoi aver fatto il backup, e quando l'app viene sbloccata.
    [entries.length, showSettings, location.pathname, backupTick, isUnlocked],
  );

  // Aggiornamento automatico: appena c'è una nuova versione la applica e ricarica.
  // Se stai scrivendo (diario o nota serale) aspetta, per non farti perdere il testo.
  const isWriting = showQuickJournal || showEveningNote;
  useEffect(() => {
    if (!needRefresh) return;
    // Il ricaricamento vero lo fa il listener su controllerchange; qui si chiede solo l'attivazione.
    if (isWriting) {
      toast('Aggiornamento pronto', {
        id: 'update-ready',
        description: 'L\'app si aggiornerà appena finisci di scrivere.',
        icon: <RefreshCw className="text-primary" size={20} />,
        duration: Infinity,
      });
      return;
    }
    toast.dismiss('update-ready');
    toast.loading('Aggiornamento in corso…', { id: 'update-applying' });
    updateServiceWorker(true);
  }, [needRefresh, isWriting, updateServiceWorker]);

  // Check for existing PIN and load initial data
  useEffect(() => {
    const pinExists = readHasPin();
    setHasPin(pinExists);

    // Dopo un ricaricamento per aggiornamento (solo in questa scheda) resta sbloccata.
    // Il flag vale 10 secondi e si elimina subito: oltre, serve di nuovo il PIN.
    try {
      const stamp = Number(sessionStorage.getItem('resume_unlocked'));
      sessionStorage.removeItem('resume_unlocked');
      const age = Date.now() - stamp;
      // Con la cifratura attiva la chiave dei dati sparisce con il ricaricamento: serve il PIN
      if (pinExists && !vaultEnabled() && Number.isFinite(stamp) && stamp > 0 && age >= 0 && age < 10_000) {
        setIsUnlocked(true);
        setSessionStarted(true);
      }
    } catch { /* noop */ }

    // Senza cifratura il diario si legge subito. Con la cifratura si legge dopo lo sblocco (vedi sotto).
    if (!vaultEnabled()) {
      const savedEntries = localStorage.getItem('diary_entries');
      if (!savedEntries) {
        setEntriesLoaded(true);
      } else {
        try {
          setEntries(JSON.parse(savedEntries));
          setEntriesLoaded(true);
        } catch (e) {
          // Se non si legge, non si salva niente sopra: i dati restano dove sono
          console.error("Failed to parse entries", e);
          setEntriesError(true);
        }
      }
    }

    const savedSettings = localStorage.getItem('app_settings');
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings);
        if (settings.remindersEnabled !== undefined) setRemindersEnabled(settings.remindersEnabled);
        if (settings.reminderHour !== undefined) setReminderHour(settings.reminderHour);
        if (settings.eveningReminderEnabled !== undefined) setEveningReminderEnabled(settings.eveningReminderEnabled);
        if (settings.eveningReminderHour !== undefined) setEveningReminderHour(settings.eveningReminderHour);
        if (settings.dismissedDate !== undefined) setDismissedDate(settings.dismissedDate);
        if (['light', 'dark', 'system'].includes(settings.theme)) setTheme(settings.theme);
        if (settings.avatarUrl) setAvatarUrl(settings.avatarUrl);
      } catch (e) {
        console.error("Failed to parse settings", e);
      }
    }

    setSettingsLoaded(true);

    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  // Apply theme to document
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    // La barra di stato del telefono prende il colore dello sfondo dell'app
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', isDark ? '#141411' : '#fdf9f3');
  }, [isDark]);

  // Quando una nuova versione prende il controllo, ricarica la pagina per mostrarla.
  // Se stai scrivendo aspetta, e dopo il ricaricamento non richiede di nuovo il PIN.
  const isWritingRef = useRef(false);
  const reloadPendingRef = useRef(false);
  const isUnlockedRef = useRef(false);
  useEffect(() => {
    isUnlockedRef.current = isUnlocked;
  }, [isUnlocked]);

  // ── Blocco automatico ───────────────────────────────────────────────────
  // Se esci dall'app per più del tempo scelto nelle Impostazioni, al ritorno serve il PIN.
  const hiddenAtRef = useRef<number | null>(null);
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        return;
      }
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      if (hiddenAt === null || !isUnlockedRef.current) return;

      const minutes = getAutoLockMinutes();
      if (minutes < 0) return; // "Mai"
      if (Date.now() - hiddenAt >= minutes * 60_000) setIsUnlocked(false);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Mentre il PIN copre l'app, ciò che sta sotto non deve essere raggiungibile nemmeno da
  // tastiera o lettore di schermo. L'app stessa è resa inerte nel JSX; qui si fa lo stesso con
  // le finestre che React disegna fuori dall'app (conferme, respirazione guidata).
  useEffect(() => {
    if (isUnlocked) return;
    const outside = Array.from(document.body.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el.id !== 'root' && !['SCRIPT', 'STYLE'].includes(el.tagName),
    );
    outside.forEach((el) => el.setAttribute('inert', ''));
    return () => outside.forEach((el) => el.removeAttribute('inert'));
  }, [isUnlocked]);

  const reloadForUpdate = () => {
    // Il flag di ripresa si salva solo se l'app è davvero sbloccata in questo momento,
    // altrimenti un aggiornamento arrivato sulla schermata del PIN la aggirerebbe.
    // Con la cifratura attiva non si può: la chiave dei dati sparisce con il ricaricamento.
    if (isUnlockedRef.current && !vaultEnabled()) {
      try { sessionStorage.setItem('resume_unlocked', String(Date.now())); } catch { /* noop */ }
    }
    window.location.reload();
  };

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    // Alla primissima installazione non c'è nulla da sostituire: niente ricarica.
    const hadController = !!navigator.serviceWorker.controller;
    const onControllerChange = () => {
      if (!hadController) return;
      if (isWritingRef.current) {
        reloadPendingRef.current = true;
        toast('Aggiornamento pronto', {
          id: 'update-ready',
          description: 'L\'app si aggiornerà appena finisci di scrivere.',
          duration: Infinity,
        });
        return;
      }
      reloadForUpdate();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
  }, []);

  // ── Controllo versione tramite version.json ─────────────────────────────
  // Indipendente dal service worker: confronta la versione in uso con quella online,
  // all'apertura, quando l'app torna in primo piano e ogni 30 secondi.
  const pendingUpdateIdRef = useRef<string | null>(null);

  const applyHardUpdate = (targetId: string) => {
    markUpdateAttempt(targetId);
    hardUpdate(() => {
      // Resta sbloccata dopo il ricaricamento solo se lo era davvero (vedi reloadForUpdate)
      if (isUnlockedRef.current && !vaultEnabled()) {
        try { sessionStorage.setItem('resume_unlocked', String(Date.now())); } catch { /* noop */ }
      }
    });
  };

  const checkForNewBuild = async () => {
    if (!UPDATES_ENABLED) return;
    const latest = await fetchLatestBuild();
    if (!latest || latest.id === CURRENT_BUILD.id) return;
    if (!shouldAttemptUpdate(latest.id)) return;
    if (isWritingRef.current) {
      // Non interrompe chi sta scrivendo: aggiorna appena esce dal diario o dalla nota
      pendingUpdateIdRef.current = latest.id;
      toast('Aggiornamento pronto', {
        id: 'update-ready',
        description: 'L\'app si aggiornerà appena finisci di scrivere.',
        duration: Infinity,
      });
      return;
    }
    toast.loading('Aggiornamento in corso…', { id: 'update-applying' });
    applyHardUpdate(latest.id);
  };

  const checkForNewBuildRef = useRef(checkForNewBuild);
  checkForNewBuildRef.current = checkForNewBuild;

  useEffect(() => {
    if (!UPDATES_ENABLED) return;
    const run = () => { void checkForNewBuildRef.current(); };
    const onVisible = () => { if (document.visibilityState === 'visible') run(); };

    run();
    const interval = window.setInterval(onVisible, 30_000);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', run);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', run);
    };
  }, []);

  useEffect(() => {
    isWritingRef.current = isWriting;
    if (isWriting) return;
    if (pendingUpdateIdRef.current) {
      const id = pendingUpdateIdRef.current;
      pendingUpdateIdRef.current = null;
      toast.dismiss('update-ready');
      applyHardUpdate(id);
      return;
    }
    if (reloadPendingRef.current) {
      reloadPendingRef.current = false;
      reloadForUpdate();
    }
  }, [isWriting]);

  // Pulsante "Controlla aggiornamenti" nelle Impostazioni
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);

  const handleCheckUpdates = async () => {
    setIsCheckingUpdates(true);
    const toastId = toast.loading('Ricerca aggiornamenti in corso…');
    try {
      if (!UPDATES_ENABLED) {
        toast.info('In sviluppo gli aggiornamenti sono disattivati', { id: toastId });
        return;
      }
      // In parallelo si chiede anche al service worker di cercare, per tenerlo allineato
      swRegistrationRef.current?.update().catch(() => {});

      const latest = await fetchLatestBuild(10_000);
      if (!latest) {
        toast.error('Impossibile verificare. Sei offline?', { id: toastId });
      } else if (latest.id === CURRENT_BUILD.id) {
        toast.success(`App aggiornata (versione ${CURRENT_BUILD.label})`, { id: toastId });
      } else {
        toast.loading('Nuova versione trovata, aggiorno…', { id: toastId });
        // Il pulsante ignora il limite di tentativi: se lo premi, aggiorna davvero
        applyHardUpdate(latest.id);
      }
    } catch {
      toast.error('Impossibile verificare gli aggiornamenti', { id: toastId });
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  // A ogni cambio di vista (tab, diario, impostazioni, motivazioni) si riparte dall'alto,
  // altrimenti la pagina resta alla posizione di scroll della schermata precedente.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname, showQuickJournal, showSettings, showMotivations]);

  // Scorciatoia "Nuovo pensiero" dall'icona dell'app (/#/diary?new=1): apre direttamente il form.
  // Se l'app è bloccata il form compare appena inserisci il PIN.
  useEffect(() => {
    if (location.pathname !== '/diary') return;
    if (new URLSearchParams(location.search).get('new') !== '1') return;
    setEditingEntry(null);
    setShowQuickJournal(true);
    navigate('/diary', { replace: true });
  }, [location.pathname, location.search, navigate]);

  // ── Tasto indietro del telefono ─────────────────────────────────────────
  // Impostazioni, scrittura, Motivazioni, Nota serale, Respirazione e il premio si aprono sopra
  // la pagina senza cambiare indirizzo, quindi "indietro" uscirebbe dall'app. Ogni volta che una
  // si apre si aggiunge un passo alla cronologia (un segno nello stato dell'indirizzo): "indietro"
  // toglie il segno e chiude la schermata. Se si chiude con il suo pulsante, il passo si toglie da solo.
  const settingsBackRef = useRef<(() => boolean) | null>(null);
  const overlayOpen = showSettings || showQuickJournal || showMotivations || showEveningNote || showBreathing || !!award;
  const hasMarker = !!(location.state as { ov?: boolean } | null)?.ov;
  const prevOverlayRef = useRef(false);
  const prevMarkerRef = useRef(false);

  const pushMarker = () =>
    navigate(location.pathname + location.search, { state: { ...(location.state as object | null), ov: true } });

  /** "Indietro" a una schermata aperta: chiude lo strato più alto. */
  const handleBack = () => {
    // Con il PIN davanti non si chiude niente: si rimette il passo e basta
    if (!isUnlockedRef.current) {
      pushMarker();
      return;
    }
    if (award) return setAward(null);
    if (showBreathing) return setShowBreathing(false);
    if (showEveningNote) return setShowEveningNote(false);
    if (showQuickJournal) {
      setShowQuickJournal(false);
      setEditingEntry(null);
      return;
    }
    if (showMotivations) return setShowMotivations(false);
    if (showSettings) {
      // Dentro le Impostazioni "indietro" chiude prima la finestra o la sottopagina aperta
      if (settingsBackRef.current?.()) pushMarker();
      else setShowSettings(false);
    }
  };

  // Se una schermata si chiude per portare a un'altra pagina (es. "Come ti senti ora?" dopo il respiro),
  // il suo passo nella cronologia diventa quella pagina: un "indietro" lì sopra torna alla Home.
  const leaveToRef = useRef<string | null>(null);
  const closeOverlayAndGo = (to: string) => {
    leaveToRef.current = to;
    setShowBreathing(false);
  };

  useEffect(() => {
    const wasOpen = prevOverlayRef.current;
    const hadMarker = prevMarkerRef.current;
    prevOverlayRef.current = overlayOpen;
    prevMarkerRef.current = hasMarker;

    if (!overlayOpen && wasOpen && leaveToRef.current) {
      const to = leaveToRef.current;
      leaveToRef.current = null;
      navigate(to, { replace: hasMarker });
      return;
    }

    if (overlayOpen && !wasOpen && !hasMarker) pushMarker(); // si è appena aperta una schermata
    else if (!overlayOpen && wasOpen && hasMarker) navigate(-1); // chiusa con il suo pulsante
    else if (overlayOpen && hadMarker && !hasMarker) handleBack(); // premuto "indietro"
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlayOpen, hasMarker]);

  // Con la cifratura attiva il diario si legge dopo lo sblocco, quando la chiave è in memoria
  useEffect(() => {
    if (entriesLoaded || entriesError || !isUnlocked || !vaultEnabled() || !vaultUnlocked()) return;
    let cancelled = false;
    void readPrivate<DiaryEntry[]>('diary_entries').then(result => {
      if (cancelled) return;
      if (result.ok) {
        setEntries(Array.isArray(result.value) ? result.value : []);
        setEntriesLoaded(true);
      } else {
        setEntriesError(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isUnlocked, entriesLoaded, entriesError]);

  // Il messaggio esce dopo lo sblocco: prima la schermata del PIN non ha la barra dei messaggi
  useEffect(() => {
    if (!entriesError || !isUnlocked) return;
    toast.error('Non riesco a leggere i pensieri salvati', {
      id: 'entries-unreadable',
      description: 'Non ho cambiato niente. Se hai un backup, importalo da Impostazioni, Dati e backup.',
      duration: Infinity,
    });
  }, [entriesError, isUnlocked]);

  // Salva il diario a ogni modifica, ma solo dopo averlo letto: salvare l'elenco vuoto di
  // partenza sopra quello vero lo cancellerebbe.
  useEffect(() => {
    if (!entriesLoaded) return;
    void writePrivate('diary_entries', entries);
  }, [entries, entriesLoaded]);

  const saveSettingsLocally = (
    reminders: boolean,
    hour: number,
    dismissed: string | null,
    currentTheme: ThemePreference,
    currentAvatar: string | null,
    eveningReminders: boolean,
    eveningHour: number,
  ) => {
    const settings = {
      remindersEnabled: reminders,
      reminderHour: hour,
      eveningReminderEnabled: eveningReminders,
      eveningReminderHour: eveningHour,
      dismissedDate: dismissed,
      theme: currentTheme,
      avatarUrl: currentAvatar,
    };
    safeSetItem('app_settings', JSON.stringify(settings));
  };

  const handleToggleReminders = async (enabled: boolean) => {
    try {
      await syncPushPreferences({
        morningEnabled: enabled,
        morningHour: reminderHour,
        eveningEnabled: eveningReminderEnabled,
        eveningHour: eveningReminderHour,
      });
      setRemindersEnabled(enabled);
      saveSettingsLocally(enabled, reminderHour, dismissedDate, theme, avatarUrl, eveningReminderEnabled, eveningReminderHour);
      await saveReminderSettings({ enabled, hour: reminderHour });
      toast.success(enabled ? 'Promemoria mattutino attivato' : 'Promemoria mattutino disattivato');
    } catch (error) {
      console.error('Unable to update morning push reminder', error);
      toast.error(error instanceof Error ? error.message : 'Impossibile configurare le notifiche push');
    }
  };

  const handleReminderHourChange = (hour: number) => {
    setReminderHour(hour);
    saveSettingsLocally(remindersEnabled, hour, dismissedDate, theme, avatarUrl, eveningReminderEnabled, eveningReminderHour);
    saveReminderSettings({ enabled: remindersEnabled, hour });
    syncPushPreferences({
      morningEnabled: remindersEnabled,
      morningHour: hour,
      eveningEnabled: eveningReminderEnabled,
      eveningHour: eveningReminderHour,
    }).catch(error => {
      console.error('Unable to update morning reminder hour', error);
      toast.error('Orario salvato sul dispositivo, ma non ancora sincronizzato');
    });
  };

  const handleToggleEveningReminder = async (enabled: boolean) => {
    try {
      await syncPushPreferences({
        morningEnabled: remindersEnabled,
        morningHour: reminderHour,
        eveningEnabled: enabled,
        eveningHour: eveningReminderHour,
      });
      setEveningReminderEnabled(enabled);
      saveSettingsLocally(remindersEnabled, reminderHour, dismissedDate, theme, avatarUrl, enabled, eveningReminderHour);
      await saveEveningReminderSettings({ enabled, hour: eveningReminderHour });
      toast.success(enabled ? 'Promemoria serale attivato' : 'Promemoria serale disattivato');
    } catch (error) {
      console.error('Unable to update evening push reminder', error);
      toast.error(error instanceof Error ? error.message : 'Impossibile configurare le notifiche push');
    }
  };

  const handleEveningReminderHourChange = (hour: number) => {
    setEveningReminderHour(hour);
    saveSettingsLocally(remindersEnabled, reminderHour, dismissedDate, theme, avatarUrl, eveningReminderEnabled, hour);
    saveEveningReminderSettings({ enabled: eveningReminderEnabled, hour });
    syncPushPreferences({
      morningEnabled: remindersEnabled,
      morningHour: reminderHour,
      eveningEnabled: eveningReminderEnabled,
      eveningHour: hour,
    }).catch(error => {
      console.error('Unable to update evening reminder hour', error);
      toast.error('Orario salvato sul dispositivo, ma non ancora sincronizzato');
    });
  };

  const handleThemeChange = (newTheme: ThemePreference) => {
    setTheme(newTheme);
    saveSettingsLocally(remindersEnabled, reminderHour, dismissedDate, newTheme, avatarUrl, eveningReminderEnabled, eveningReminderHour);
  };

  const handleAvatarChange = (newAvatar: string | null) => {
    setAvatarUrl(newAvatar);
    saveSettingsLocally(remindersEnabled, reminderHour, dismissedDate, theme, newAvatar, eveningReminderEnabled, eveningReminderHour);
  };

  const handleDismissReminder = () => {
    const todayStr = new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase();
    setDismissedDate(todayStr);
    saveSettingsLocally(remindersEnabled, reminderHour, todayStr, theme, avatarUrl, eveningReminderEnabled, eveningReminderHour);
  };

  const todayStr = new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase();
  const checkedInToday = hasCheckedInToday(entries);

  // Today's evening note (from the most recent entry of today)
  const todayEveningNote = entries.find(e => e.date === todayStr)?.eveningNote;

  // Migrate devices that already had reminders enabled before Web Push was added.
  useEffect(() => {
    if (!settingsLoaded || (!remindersEnabled && !eveningReminderEnabled)) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    syncPushPreferences({
      morningEnabled: remindersEnabled,
      morningHour: reminderHour,
      eveningEnabled: eveningReminderEnabled,
      eveningHour: eveningReminderHour,
    }).catch(error => console.warn('Push reminder migration pending', error));
  }, [settingsLoaded]);

  const shouldShowBanner = remindersEnabled && !checkedInToday && dismissedDate !== todayStr && currentTab !== 'checkin' && !showSettings;

  /** Se il diario non è stato letto, salvare sopra rischierebbe di perderlo: meglio dirlo. */
  const canWriteEntries = (): boolean => {
    if (entriesLoaded) return true;
    toast.error('Non posso salvare adesso', {
      id: 'entries-not-ready',
      description: 'Il diario non è stato letto, quindi non scrivo sopra. Riapri l\'app o importa un backup.',
    });
    return false;
  };

  const handleSaveEntry = (newEntryData: Omit<DiaryEntry, 'id' | 'timestamp' | 'date' | 'time' | 'uid'>) => {
    if (!canWriteEntries()) return;
    if (editingEntry) {
      const updatedEntries = entries.map(e =>
        e.id === editingEntry.id
          ? { ...e, mood: newEntryData.mood, note: newEntryData.note }
          : e
      );
      setEntries(updatedEntries);
      setEditingEntry(null);
      showReceipt('Pensiero aggiornato');
    } else {
      const now = new Date();
      const dateOpts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
      const timeOpts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hour12: false };

      const newEntry: DiaryEntry = {
        ...newEntryData,
        id: crypto.randomUUID(),
        timestamp: now.getTime(),
        date: now.toLocaleDateString('it-IT', dateOpts).toUpperCase(),
        time: now.toLocaleTimeString('it-IT', timeOpts),
        uid: 'local-user',
      };

      const updatedEntries = [newEntry, ...entries];
      setEntries(updatedEntries);

      // Prevent the server from sending today's morning reminder.
      recordReminderActivity('checkin', localDateKey(now)).catch(error =>
        console.warn('Unable to sync check-in date for push reminders', error)
      );

      // Se con questo salvataggio l'obiettivo della settimana è raggiunto, al posto della
      // semplice conferma arriva il premio con la dedica.
      const claim = claimAward(updatedEntries, now);
      if (claim) {
        setAward({ number: claim.number, goal: getWeeklyGoal(), dedication: dedicationFor(claim.number) });
        playAwardChime();
        buzz([40, 80, 40, 80, 120]);
      } else {
        const { streak } = streakDetails(updatedEntries, now);
        showReceipt('Salvato', streak > 0 ? `Giorno ${streak}` : undefined, quoteForMood(newEntry.mood).text);
      }
    }
    // Chiude la tastiera, che altrimenti può restare aperta e bloccare lo scroll su mobile
    (document.activeElement as HTMLElement | null)?.blur?.();
    setShowQuickJournal(false);
    // Dalla scrittura (che ha il suo passo nella cronologia) si sostituisce quel passo,
    // così "indietro" dal Diario torna dov'eri e non alla scrittura già chiusa.
    navigate('/diary', { replace: hasMarker });
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  };

  /** Save/update the evening note for today. */
  const handleSaveEveningNote = (note: string) => {
    if (!canWriteEntries()) return;
    const now = new Date();
    const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
    const todayEnd   = new Date(now); todayEnd.setHours(23, 59, 59, 999);

    const todayEntryIndex = entries.findIndex(
      e => e.timestamp >= todayStart.getTime() && e.timestamp <= todayEnd.getTime()
    );

    let updatedEntries: DiaryEntry[];

    if (todayEntryIndex >= 0) {
      // Aggiorna l'entry di oggi
      updatedEntries = entries.map((e, i) =>
        i === todayEntryIndex ? { ...e, eveningNote: note } : e
      );
    } else {
      // Crea un'entry leggera (solo nota serale, mood neutro)
      const dateOpts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
      const timeOpts: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hour12: false };
      const newEntry: DiaryEntry = {
        id: crypto.randomUUID(),
        timestamp: now.getTime(),
        date: now.toLocaleDateString('it-IT', dateOpts).toUpperCase(),
        time: now.toLocaleTimeString('it-IT', timeOpts),
        mood: 'Neutro',
        note: '',
        uid: 'local-user',
        eveningNote: note,
        eveningNoteOnly: true, // non conta per lo streak
      };
      updatedEntries = [newEntry, ...entries];
    }

    setEntries(updatedEntries);
    recordReminderActivity('evening-note', localDateKey(now)).catch(error =>
      console.warn('Unable to sync evening-note date for push reminders', error)
    );
    setShowEveningNote(false);
    showReceipt('Nota serale salvata');
  };

  /** Elimina un singolo pensiero. Lo stato viene salvato in localStorage dall'effetto su `entries`. */
  const handleDeleteEntry = (id: string) => {
    if (!canWriteEntries()) return;
    setEntries(prev => prev.filter(e => e.id !== id));
    toast.success('Pensiero eliminato');
  };

  /** Importa un backup JSON: valida le voci e le unisce a quelle presenti, senza ricaricare l'app. */
  const handleImportEntries = (raw: unknown): { added: number; skipped: number; quotes: number } => {
    const { valid, skipped } = parseBackup(raw);
    const { merged, added } = mergeEntries(entries, valid);
    if (added > 0) setEntries(merged);
    // Se il diario non si leggeva, un backup importato lo sostituisce: da qui si può salvare di nuovo
    if (entriesError && valid.length > 0) {
      setEntriesError(false);
      setEntriesLoaded(true);
      toast.dismiss('entries-unreadable');
    }
    // I preferiti e le frasi personali viaggiano nello stesso file
    const quotes = importQuoteData(raw);
    return { added, skipped, quotes };
  };

  const handleLogout = () => {
    setIsUnlocked(false);
  };

  // A ogni sblocco si registra l'accesso. Se nel frattempo qualcuno ha provato un PIN
  // sbagliato, lo dici subito, come fa una banca.
  const handleUnlocked = () => {
    const { failed } = recordUnlock();
    setIsUnlocked(true);
    if (failed > 0) {
      window.setTimeout(() => {
        toast.warning(
          failed === 1
            ? '1 tentativo di sblocco con PIN errato dall\'ultimo accesso'
            : `${failed} tentativi di sblocco con PIN errato dall'ultimo accesso`,
          { id: 'failed-unlocks', duration: 10000 },
        );
      }, 700);
    }
  };

  if (showSplash || hasPin === null) {
    return <SplashScreen />;
  }

  // Primo accesso della sessione: finché non si inserisce il PIN l'app non viene nemmeno disegnata
  if (!isUnlocked && !sessionStarted) {
    if (recovering) {
      return (
        <RecoveryReset
          onCancel={() => setRecovering(false)}
          onDone={() => {
            setRecovering(false);
            handleUnlocked();
            setSessionStarted(true);
          }}
        />
      );
    }
    return (
      <PinLock
        isSetup={!hasPin}
        allowBiometric
        onForgot={() => setRecovering(true)}
        onUnlock={() => {
          handleUnlocked();
          setSessionStarted(true);
          setHasPin(true);
        }}
      />
    );
  }

  // Forma del segnaposto mentre si scarica una pagina caricata a richiesta
  const fallbackKind: SkeletonKind = showSettings
    ? 'settings'
    : showMotivations
      ? 'motivations'
      : showQuickJournal
        ? 'generic'
        : location.pathname === '/journey'
          ? 'journey'
          : location.pathname === '/echoes'
            ? 'echoes'
            : 'generic';

  const renderContent = () => {
    if (showSettings) {
      return (
        <Settings
          initialPage={settingsStart}
          onBack={() => setShowSettings(false)}
          remindersEnabled={remindersEnabled}
          onToggleReminders={handleToggleReminders}
          reminderHour={reminderHour}
          onReminderHourChange={handleReminderHourChange}
          eveningReminderEnabled={eveningReminderEnabled}
          onToggleEveningReminder={handleToggleEveningReminder}
          eveningReminderHour={eveningReminderHour}
          onEveningReminderHourChange={handleEveningReminderHourChange}
          onLogout={handleLogout}
          onCheckUpdates={handleCheckUpdates}
          isCheckingUpdates={isCheckingUpdates}
          theme={theme}
          onThemeChange={handleThemeChange}
          avatarUrl={avatarUrl}
          onAvatarChange={handleAvatarChange}
          profileName={profileName}
          onProfileNameChange={(name) => setProfileNameState(setProfileName(name))}
          entries={entries}
          onImportEntries={handleImportEntries}
          backHandlerRef={settingsBackRef}
        />
      );
    }

    if (showQuickJournal) {
      return (
        <QuickJournal
          onBack={() => {
            setShowQuickJournal(false);
            setEditingEntry(null);
          }}
          onSave={handleSaveEntry}
          initialEntry={editingEntry}
        />
      );
    }

    if (showMotivations) {
      return (
        <Motivations
          onClose={() => setShowMotivations(false)}
        />
      );
    }

    // Con la cifratura attiva il diario si legge dopo lo sblocco: finché non è pronto si mostra la
    // forma della pagina, invece di una Home vuota con "Giorno 0" che poi cambia
    if (!entriesLoaded && !entriesError && ['/', '/diary', '/journey'].includes(location.pathname)) {
      return <PageSkeleton kind={location.pathname === '/diary' ? 'diary' : location.pathname === '/journey' ? 'journey' : 'home'} />;
    }

    return (
      <Routes>
        <Route path="/" element={
          <Home
            onWriteNote={() => {
              // "Scrivi nel diario" apre subito la scrittura. Se la chiudi torni in Home.
              setEditingEntry(null);
              setShowQuickJournal(true);
            }}
            onOpenDiaryEntry={(entryId) => navigate('/diary', { state: { focusEntryId: entryId } })}
            onNavigateToCheckIn={() => navigate('/checkin')}
            onMotivationsClick={() => setShowMotivations(true)}
            entries={entries}
            name={profileName}
            eveningReminderEnabled={eveningReminderEnabled}
            onOpenEveningNote={() => setShowEveningNote(true)}
            todayEveningNote={todayEveningNote}
            onOpenBreathing={() => setShowBreathing(true)}
            backupReminder={backupReminder}
            onOpenBackup={() => openSettings()}
            onSnoozeBackup={() => {
              snoozeBackupReminder();
              setBackupTick((n) => n + 1);
            }}
          />
        } />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="/checkin" element={<CheckIn onSave={handleSaveEntry} alreadyCheckedIn={checkedInToday} />} />
        <Route path="/diary" element={
          <Diary
            entries={entries}
            onAddEntry={() => {
              setEditingEntry(null);
              setShowQuickJournal(true);
            }}
            onEditEntry={(entry) => {
              setEditingEntry(entry);
              setShowQuickJournal(true);
            }}
            onDeleteEntry={handleDeleteEntry}
          />
        } />
        <Route path="/journey" element={
          <Journey
            entries={entries}
            onOpenDiaryEntry={(entryId) => navigate('/diary', { state: { focusEntryId: entryId } })}
          />
        } />
        <Route path="/echoes" element={<Echoes onOpenSettings={() => openSettings('echoes')} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  };

  return (
    <div className="min-h-dvh text-on-surface font-sans selection:bg-primary-container selection:text-on-primary-container flex justify-center">
      <AmbientBackground />
      <Toaster position="top-center" richColors offset="calc(env(safe-area-inset-top) + 16px)" />
      <div
        className={`w-full max-w-[430px] relative min-h-dvh ${
          // Impostazioni, scrittura e Motivazioni non hanno la barra in basso: niente spazio per lei,
          // così la pagina non scorre a vuoto
          showSettings || showQuickJournal || showMotivations
            ? 'pb-[env(safe-area-inset-bottom)]'
            : 'pb-[calc(7rem+env(safe-area-inset-bottom))]'
        }`}
        inert={!isUnlocked}
        aria-hidden={!isUnlocked ? true : undefined}
      >
        {!showSettings && !showQuickJournal && !showMotivations && (
          <TopBar
            title="Conoscermi"
            onSettingsClick={() => openSettings()}
            onMotivationsClick={() => setShowMotivations(true)}
            avatarUrl={avatarUrl}
            privacyMode={privacyMode}
            onTogglePrivacy={togglePrivacy}
          />
        )}

        <main
          // Dietro un foglio (nota della sera, traguardo) la pagina si allontana un poco e si spegne.
          // A riposo non ha nessuna trasformazione, così i suoi elementi fissi restano al loro posto.
          className={`px-6 origin-top transition-[scale,opacity] duration-300 ease-out motion-reduce:transition-opacity ${
            showEveningNote || award ? 'scale-[0.96] opacity-70 motion-reduce:scale-100' : ''
          } ${
            showSettings
              ? 'pt-0' // l'intestazione fissa delle Impostazioni tiene da sé lo spazio sopra
              : showQuickJournal || showMotivations
                ? 'pt-[calc(3rem+env(safe-area-inset-top))]'
                : 'pt-[calc(6rem+env(safe-area-inset-top))]'
          }`}
        >
          {shouldShowBanner && !showQuickJournal && !showMotivations && (
            <ReminderBanner
              onClose={handleDismissReminder}
              onClick={() => {
                navigate('/checkin');
                handleDismissReminder();
              }}
            />
          )}
          <Suspense fallback={<PageSkeleton kind={fallbackKind} />}>
            <PageTransition path={location.pathname}>{renderContent()}</PageTransition>
          </Suspense>
        </main>

        {/* Evening Note Modal */}
        {showEveningNote && (
          <EveningNote
            existingNote={todayEveningNote}
            onSave={handleSaveEveningNote}
            onClose={() => setShowEveningNote(false)}
          />
        )}

        {showBreathing && (
          <Suspense fallback={null}>
            <Breathing
              onClose={() => setShowBreathing(false)}
              onCheckIn={() => closeOverlayAndGo('/checkin')}
              onWrite={() => {
                setShowBreathing(false);
                setEditingEntry(null);
                setShowQuickJournal(true);
              }}
            />
          </Suspense>
        )}

        {receipt && !award && (
          <Fragment key={receipt.id}>
            <SaveReceipt title={receipt.title} subtitle={receipt.subtitle} quote={receipt.quote} onDone={() => setReceipt(null)} />
          </Fragment>
        )}

        {award && (
          <GoalAward
            number={award.number}
            goal={award.goal}
            dedication={award.dedication}
            onClose={() => setAward(null)}
          />
        )}

        {!showSettings && !showQuickJournal && !showMotivations && (
          <BottomNav
            currentTab={currentTab}
            onTabChange={(tab) => navigate(tab === 'home' ? '/' : `/${tab}`)}
          />
        )}
      </div>

      {/* Blocco automatico o pulsante "Blocca": il PIN copre l'app, che resta com'era */}
      {!isUnlocked && (recovering ? (
        <RecoveryReset
          onCancel={() => setRecovering(false)}
          onDone={() => {
            setRecovering(false);
            handleUnlocked();
          }}
        />
      ) : (
        <PinLock allowBiometric onForgot={() => setRecovering(true)} onUnlock={handleUnlocked} />
      ))}
    </div>
  );
}
