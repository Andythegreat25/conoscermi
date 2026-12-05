import { Bell, Palette, Database, Info, Key, Smartphone, Lock, Camera, ArrowLeft, Target, MessageCircleHeart, Pencil, Check, X } from 'lucide-react';
import { useState, useEffect, useRef, ChangeEvent, type FormEvent, type MutableRefObject } from 'react';
import { toast } from 'sonner';
import { DiaryEntry, ThemePreference } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { PinLock } from './PinLock';
import { DefaultAvatar } from './DefaultAvatar';
import { APP_VERSION } from '../utils/updates';
import { MAX_NAME_LENGTH } from '../utils/profile';
import { wipeAllData } from '../utils/wipe';
import { resizeImageToDataUrl } from '../utils/image';
import { isStoragePersisted, markBackupDone } from '../utils/storage';
import { hasPin, getAutoLockMinutes, setAutoLockMinutes } from '../utils/pin';
import { vaultEnabled, vaultSupported, prepareVault, disableVault, regenerateRecoveryCode } from '../utils/vault';
import { RecoveryKeyDialog } from './RecoveryKeyDialog';
import {
  isBiometricSupported,
  isBiometricEnabled,
  createBiometricCredential,
  saveBiometric,
  disableBiometric,
} from '../utils/biometric';
import { streakDetails } from '../utils/streak';
import { lastBackupAt, timeAgo } from '../utils/security';
import { securitySummary, securityHeadline } from './SecurityCenter';
import { SettingsGroup, SettingsRow, StickyHeader } from './settings/ui';
import { SecurityPage } from './settings/SecurityPage';
import { NotificationsPage } from './settings/NotificationsPage';
import { AppearancePage, THEME_OPTIONS } from './settings/AppearancePage';
import { DataPage, type StorageBreakdown } from './settings/DataPage';
import { AboutPage } from './settings/AboutPage';
import { GoalPage } from './settings/GoalPage';
import { EchoesPage } from './settings/EchoesPage';
import { hasGeminiKey } from '../utils/gemini';
import { getWeeklyGoal, setWeeklyGoal, awardedCount } from '../utils/goal';
import { soundEnabled } from '../utils/feedback';
import { exportQuoteData } from '../utils/quotes';

/** Un'azione delicata che parte solo dopo aver inserito il PIN attuale. */
interface PinGate {
  title: string;
  subtitle: string;
  /** Riceve il PIN appena digitato, per chi deve derivarne una chiave. */
  run: (pin?: string) => void;
}

export type SettingsPageId = 'main' | 'security' | 'notifications' | 'goal' | 'echoes' | 'appearance' | 'data' | 'about';
type Page = SettingsPageId;

interface SettingsProps {
  onBack: () => void;
  /** Pagina da aprire subito (per esempio dall'avviso negli Echi). Di solito il menu. */
  initialPage?: SettingsPageId;
  remindersEnabled: boolean;
  onToggleReminders: (enabled: boolean) => Promise<void>;
  reminderHour: number;
  onReminderHourChange: (hour: number) => void;
  eveningReminderEnabled: boolean;
  onToggleEveningReminder: (enabled: boolean) => Promise<void>;
  eveningReminderHour: number;
  onEveningReminderHourChange: (hour: number) => void;
  onLogout: () => void;
  onCheckUpdates: () => void;
  isCheckingUpdates?: boolean;
  theme: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
  avatarUrl: string | null;
  onAvatarChange: (url: string | null) => void;
  /** Nome facoltativo, vuoto se non l'hai scelto. */
  profileName: string;
  onProfileNameChange: (name: string) => void;
  entries: DiaryEntry[];
  onImportEntries: (raw: unknown) => { added: number; skipped: number; quotes: number };
  /**
   * Il tasto indietro del telefono passa da qui: se c'è una finestra o una sottopagina aperta la
   * chiude e restituisce true, altrimenti false e l'app chiude le Impostazioni.
   */
  backHandlerRef?: MutableRefObject<(() => boolean) | null>;
}

const hh = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

export function Settings({
  onBack,
  initialPage = 'main',
  remindersEnabled,
  onToggleReminders,
  reminderHour,
  onReminderHourChange,
  eveningReminderEnabled,
  onToggleEveningReminder,
  eveningReminderHour,
  onEveningReminderHourChange,
  onLogout,
  onCheckUpdates,
  isCheckingUpdates = false,
  theme,
  onThemeChange,
  avatarUrl,
  onAvatarChange,
  profileName,
  onProfileNameChange,
  entries,
  onImportEntries,
  backHandlerRef,
}: SettingsProps) {
  const [page, setPage] = useState<Page>(initialPage);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [goal, setGoal] = useState<number>(() => getWeeklyGoal());
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [storageBreakdown, setStorageBreakdown] = useState<StorageBreakdown | null>(null);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isUpdatingReminder, setIsUpdatingReminder] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<'clear' | 'backup-first' | null>(null);
  const [changingPin, setChangingPin] = useState(false);
  const [vaultOn, setVaultOn] = useState(() => vaultEnabled());
  const [recoveryFlow, setRecoveryFlow] = useState<{
    code: string;
    confirmLabel?: string;
    onConfirm: () => Promise<void>;
    onCancel?: () => void;
  } | null>(null);
  const [pinGate, setPinGate] = useState<PinGate | null>(null);
  const [autoLock, setAutoLock] = useState<number>(() => getAutoLockMinutes());
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    void isStoragePersisted().then(setPersisted);
  }, []);
  const [bioSupported, setBioSupported] = useState(false);
  const [bioOn, setBioOn] = useState(() => isBiometricEnabled());
  useEffect(() => {
    void isBiometricSupported().then(setBioSupported);
  }, []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cambiando pagina si riparte dall'alto
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // ── #10 Storage breakdown dettagliato, ricalcolato quando cambiano voci o avatar ──
  useEffect(() => {
    const entriesStr = JSON.stringify(entries);
    const fullSettingsStr = localStorage.getItem('app_settings') || '';

    let avatarKB = 0;
    let settingsKB = 0;
    try {
      const parsed = JSON.parse(fullSettingsStr);
      const avatarStr: string = parsed.avatarUrl || '';
      // base64 → bytes approssimativo: (length * 3) / 4
      avatarKB = (avatarStr.length * 3) / 4 / 1024;
      const withoutAvatar = JSON.stringify({ ...parsed, avatarUrl: null });
      settingsKB = withoutAvatar.length / 1024;
    } catch {
      settingsKB = fullSettingsStr.length / 1024;
    }

    const entriesKB = entriesStr.length / 1024;
    const totalKB = (entriesStr.length + fullSettingsStr.length) / 1024;

    const fmt = (kb: number) =>
      kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(kb, 0).toFixed(1)} KB`;

    setStorageBreakdown({
      total: fmt(totalKB),
      diary: fmt(entriesKB),
      avatar: fmt(avatarKB),
      settings: fmt(settingsKB),
      entryCount: entries.length,
    });
  }, [entries, avatarUrl]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  // ── #3 Notification permission gestita correttamente ─────────────────────
  const handleToggle = async () => {
    setIsUpdatingReminder(true);
    try {
      if (!remindersEnabled && 'Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          await onToggleReminders(true);
        } else {
          toast.error('Abilita le notifiche nelle impostazioni del browser per usare i promemoria');
        }
      } else {
        await onToggleReminders(!remindersEnabled);
      }
    } finally {
      setIsUpdatingReminder(false);
    }
  };

  const handleToggleEvening = async () => {
    setIsUpdatingReminder(true);
    try {
      if (!eveningReminderEnabled && 'Notification' in window) {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          await onToggleEveningReminder(true);
        } else {
          toast.error('Abilita le notifiche nelle impostazioni del browser per usare i promemoria');
        }
      } else {
        await onToggleEveningReminder(!eveningReminderEnabled);
      }
    } finally {
      setIsUpdatingReminder(false);
    }
  };

  const handleExport = () => {
    // Si esporta ciò che l'app ha in memoria: con la cifratura attiva il valore salvato è illeggibile
    if (entries.length === 0) {
      toast.error('Non ci sono pensieri da esportare');
      return;
    }
    // Insieme ai pensieri viaggiano i preferiti e le frasi personali. L'importazione legge anche i vecchi backup, fatti solo di voci.
    const blob = new Blob([JSON.stringify({ app: 'conoscermi', version: 2, entries, ...exportQuoteData() })], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `conoscermi-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    markBackupDone(); // ferma il promemoria di backup della Home per un altro mese
  };

  const handleExportPDF = async () => {
    setIsExportingPDF(true);
    try {
      const { jsPDF } = await import('jspdf');
      if (entries.length === 0) {
        toast.error('Non ci sono pensieri da esportare');
        return;
      }
      const doc = new jsPDF();

      doc.setFontSize(22);
      doc.setTextColor(40, 40, 40);
      doc.text("Il Mio Diario - Conoscermi", 20, 20);

      doc.setFontSize(12);
      doc.setTextColor(100, 100, 100);
      doc.text(`Esportato il: ${new Date().toLocaleDateString('it-IT')}`, 20, 30);

      let y = 45;
      const margin = 20;
      const pageWidth = doc.internal.pageSize.getWidth();
      const maxWidth = pageWidth - (margin * 2);

      const sortedEntries = [...entries].sort((a, b) => b.timestamp - a.timestamp);

      sortedEntries.forEach((entry) => {
        const lines = doc.splitTextToSize(entry.note || "Nessuna nota.", maxWidth);
        const eveningLines = entry.eveningNote ? doc.splitTextToSize(`🌙 Sera: ${entry.eveningNote}`, maxWidth) : [];
        const entryHeight = (lines.length * 7) + (eveningLines.length * 7) + 25;

        if (y + entryHeight > 280) {
          doc.addPage();
          y = 20;
        }

        doc.setFontSize(14);
        doc.setTextColor(40, 40, 40);
        doc.setFont("helvetica", "bold");
        doc.text(`${entry.date} - ${entry.mood}`, margin, y);
        y += 7;

        doc.setFontSize(10);
        doc.setTextColor(150, 150, 150);
        doc.setFont("helvetica", "normal");
        doc.text(entry.time, margin, y);
        y += 7;

        doc.setFontSize(12);
        doc.setTextColor(60, 60, 60);
        doc.text(lines, margin, y);
        y += lines.length * 7;

        if (eveningLines.length > 0) {
          doc.setFontSize(11);
          doc.setTextColor(80, 80, 120);
          doc.text(eveningLines, margin, y);
          y += eveningLines.length * 7;
        }

        y += 15;
      });

      doc.save(`conoscermi-diario-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error("PDF Export failed:", error);
    } finally {
      setIsExportingPDF(false);
    }
  };

  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const input = e.target;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const { added, skipped, quotes } = onImportEntries(JSON.parse(reader.result as string));
        const notes: string[] = [];
        if (added === 0 && quotes === 0) notes.push('Tutte le voci erano già presenti.');
        if (quotes > 0) notes.push(`${quotes} ${quotes === 1 ? 'frase o preferito ripristinato' : 'frasi e preferiti ripristinati'}.`);
        if (skipped > 0) notes.push(`${skipped} ${skipped === 1 ? 'voce non valida ignorata' : 'voci non valide ignorate'}.`);
        toast.success(
          added === 0 && quotes > 0
            ? 'Frasi ripristinate ✓'
            : added === 1 ? 'Importata 1 nuova voce ✓' : `Importate ${added} nuove voci ✓`,
          { description: notes.length > 0 ? notes.join(' ') : undefined },
        );
      } catch {
        toast.error('File non valido. Assicurati di usare un backup esportato da Conoscermi.');
      } finally {
        // Permette di riselezionare lo stesso file
        input.value = '';
      }
    };
    reader.onerror = () => {
      toast.error('Impossibile leggere il file.');
      input.value = '';
    };
    reader.readAsText(file);
  };

  const handleClearAll = async () => {
    setPendingConfirm(null);
    toast.loading('Cancellazione in corso…', { id: 'wipe' });
    // Diario, impostazioni, PIN, Echi, preferiti, notifiche (anche sul server) e accesso anonimo
    await wipeAllData();
    window.location.reload();
  };

  /** Cambia il PIN senza ricaricare: con la cifratura attiva la chiave dei dati deve restare in memoria. */
  const handleChangePin = () => setChangingPin(true);

  /**
   * Chiede il PIN attuale prima di un'azione che porta fuori i dati o li cancella.
   * Così chi ha in mano il telefono già sbloccato non può esportare o cancellare il diario.
   */
  const requirePin = (title: string, subtitle: string, run: (pin?: string) => void) => {
    if (!hasPin()) {
      run(); // nessun PIN impostato: non c'è niente da verificare
      return;
    }
    setPinGate({ title, subtitle, run });
  };

  /**
   * Attiva o spegne lo sblocco con impronta o volto. Per attivarlo il telefono chiede prima la
   * verifica (serve un tocco), poi si conferma con il PIN: solo allora la scelta si salva.
   */
  const handleBiometricToggle = async () => {
    if (bioOn) {
      disableBiometric();
      setBioOn(false);
      toast.success('Sblocco con il telefono disattivato');
      return;
    }
    try {
      const id = await createBiometricCredential();
      requirePin(
        'Attiva lo sblocco con il telefono',
        'Inserisci il PIN per confermare. Il PIN resterà sempre disponibile.',
        () => {
          saveBiometric(id);
          setBioOn(true);
          toast.success('Sblocco con il telefono attivato');
        },
      );
    } catch {
      toast.error('Sblocco con il telefono non attivato', {
        description: 'La verifica è stata annullata o il telefono non l\'ha permessa.',
      });
    }
  };

  // ── Cifratura dei dati ───────────────────────────────────────────────────
  const describeVaultError = (error: unknown): string => {
    const code = error instanceof Error ? error.message : '';
    if (code === 'VAULT_STORAGE') return 'Non c\'è abbastanza spazio sul telefono. Non ho cambiato niente.';
    if (code === 'VAULT_VERIFY') return 'Il controllo dei dati cifrati non è andato a buon fine. Non ho cambiato niente.';
    return 'Non è andata a buon fine. Non ho cambiato niente.';
  };

  /** Dopo il PIN: prepara la cifratura, mostra la chiave di recupero e cifra solo quando l'hai salvata. */
  const startEncryption = async (pin?: string) => {
    if (!pin) {
      toast.error('Imposta prima un PIN', { description: 'La cifratura usa il PIN per proteggere la chiave dei dati.' });
      return;
    }
    toast.loading('Preparo la cifratura…', { id: 'vault' });
    try {
      const prepared = await prepareVault(pin);
      toast.dismiss('vault');
      setRecoveryFlow({
        code: prepared.recoveryCode,
        confirmLabel: 'Attiva la cifratura',
        onCancel: () => setRecoveryFlow(null),
        onConfirm: async () => {
          try {
            await prepared.commit();
            setVaultOn(true);
            setRecoveryFlow(null);
            toast.success('Cifratura attivata', { description: 'Diario ed Echi ora sono cifrati su questo telefono.' });
          } catch (error) {
            console.error('Cifratura non attivata', error);
            setRecoveryFlow(null);
            toast.error('Cifratura non attivata', { description: describeVaultError(error) });
          }
        },
      });
    } catch (error) {
      console.error('Cifratura non preparata', error);
      toast.dismiss('vault');
      toast.error('Cifratura non attivata', { description: describeVaultError(error) });
    }
  };

  const handleEnableEncryption = () => {
    // Prima un backup: se si perde tutto, almeno c'è una copia
    if (entries.length > 0 && !lastBackupAt()) {
      setPendingConfirm('backup-first');
      return;
    }
    requirePin(
      'Attiva la cifratura',
      'Inserisci il PIN per continuare. Lo userò per proteggere la chiave dei dati.',
      pin => void startEncryption(pin),
    );
  };

  const handleDisableEncryption = () => {
    requirePin(
      'Disattiva la cifratura',
      'Inserisci il PIN. I dati torneranno leggibili in chiaro su questo telefono.',
      async () => {
        try {
          await disableVault();
          setVaultOn(false);
          toast.success('Cifratura disattivata');
        } catch (error) {
          console.error('Cifratura non disattivata', error);
          toast.error('Cifratura non disattivata', { description: describeVaultError(error) });
        }
      },
    );
  };

  const handleNewRecoveryKey = () => {
    requirePin(
      'Nuova chiave di recupero',
      'Inserisci il PIN. La chiave di prima smetterà di funzionare.',
      async () => {
        try {
          const code = await regenerateRecoveryCode();
          setRecoveryFlow({
            code,
            confirmLabel: 'Fatto',
            onConfirm: async () => setRecoveryFlow(null),
          });
        } catch (error) {
          console.error('Chiave di recupero non rinnovata', error);
          toast.error('Chiave non rinnovata', { description: describeVaultError(error) });
        }
      },
    );
  };

  const handleAutoLockChange = (minutes: number) => {
    setAutoLock(minutes);
    setAutoLockMinutes(minutes);
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permette di scegliere di nuovo la stessa foto
    if (!file) return;
    try {
      // Ridotta a 256 px: una foto del telefono intera pesa megabyte e occuperebbe lo spazio del diario
      onAvatarChange(await resizeImageToDataUrl(file));
    } catch {
      toast.error('Non riesco a leggere questa immagine. Prova con un\'altra foto.');
    }
  };

  const triggerAvatarUpload = () => {
    fileInputRef.current?.click();
  };

  const startEditingName = () => {
    setNameDraft(profileName);
    setEditingName(true);
  };

  const saveName = (e?: FormEvent) => {
    e?.preventDefault();
    onProfileNameChange(nameDraft);
    setEditingName(false);
  };

  const goMain = () => setPage('main');

  // Tasto indietro del telefono: chiude lo strato più alto, dalla finestra più in cima alla sottopagina.
  // La finestra con la chiave appena creata non si chiude così: va confermata o annullata con i suoi pulsanti.
  if (backHandlerRef) {
    backHandlerRef.current = () => {
      if (recoveryFlow) {
        recoveryFlow.onCancel?.();
        return true;
      }
      if (changingPin) {
        setChangingPin(false);
        return true;
      }
      if (pinGate) {
        setPinGate(null);
        return true;
      }
      if (pendingConfirm) {
        setPendingConfirm(null);
        return true;
      }
      if (editingName) {
        setEditingName(false);
        return true;
      }
      if (page !== 'main') {
        setPage('main');
        return true;
      }
      return false;
    };
  }
  useEffect(() => () => {
    if (backHandlerRef) backHandlerRef.current = null;
  }, [backHandlerRef]);

  // ── Pagine interne ───────────────────────────────────────────────────────
  const renderPage = () => {
    switch (page) {
      case 'security':
        return (
          <SecurityPage
            onBack={goMain}
            autoLock={autoLock}
            onAutoLockChange={handleAutoLockChange}
            persisted={persisted}
            entryCount={entries.length}
            biometricSupported={bioSupported}
            biometricOn={bioOn}
            onToggleBiometric={() => void handleBiometricToggle()}
            encryption={!vaultSupported() ? 'unavailable' : vaultOn ? 'on' : 'off'}
            onEnableEncryption={handleEnableEncryption}
            onDisableEncryption={handleDisableEncryption}
            onNewRecoveryKey={handleNewRecoveryKey}
            onChangePin={() => requirePin(
              'Cambia PIN',
              'Inserisci il PIN attuale per continuare. Poi ne sceglierai uno nuovo.',
              handleChangePin,
            )}
          />
        );
      case 'notifications':
        return (
          <NotificationsPage
            onBack={goMain}
            morningOn={remindersEnabled}
            onToggleMorning={() => void handleToggle()}
            morningHour={reminderHour}
            onMorningHour={onReminderHourChange}
            eveningOn={eveningReminderEnabled}
            onToggleEvening={() => void handleToggleEvening()}
            eveningHour={eveningReminderHour}
            onEveningHour={onEveningReminderHourChange}
            busy={isUpdatingReminder}
          />
        );
      case 'goal':
        return (
          <GoalPage
            onBack={goMain}
            goal={goal}
            onGoalChange={g => {
              setGoal(g);
              setWeeklyGoal(g);
            }}
            awarded={awardedCount()}
          />
        );
      case 'echoes':
        return <EchoesPage onBack={goMain} />;
      case 'appearance':
        return <AppearancePage onBack={goMain} theme={theme} onThemeChange={onThemeChange} />;
      case 'data':
        return (
          <DataPage
            onBack={goMain}
            storage={storageBreakdown}
            persisted={persisted}
            isExportingPDF={isExportingPDF}
            onExportPDF={() => requirePin(
              'Esporta il diario',
              'Inserisci il PIN per creare il PDF. Il file conterrà tutti i tuoi pensieri.',
              handleExportPDF,
            )}
            onExportJson={() => requirePin(
              'Esporta i dati',
              'Inserisci il PIN per creare il backup. Il file conterrà tutti i tuoi pensieri, non protetti.',
              handleExport,
            )}
            onImport={handleImport}
            onClearAll={() => setPendingConfirm('clear')}
          />
        );
      case 'about':
        return <AboutPage onBack={goMain} onCheckUpdates={onCheckUpdates} isCheckingUpdates={isCheckingUpdates} />;
      default:
        return null;
    }
  };

  // ── Menu principale ──────────────────────────────────────────────────────
  const security = securitySummary({
    autoLock,
    persisted,
    biometric: !bioSupported ? 'unavailable' : bioOn ? 'on' : 'off',
    encryption: !vaultSupported() ? 'unavailable' : vaultOn ? 'on' : 'off',
    entryCount: entries.length,
  });
  const { streak } = streakDetails(entries);
  const backupAt = lastBackupAt();

  // Una sola frase di stato per la sicurezza: o "tutto in ordine" o la prima cosa da guardare
  const securitySubtitle = security.allGood
    ? `Tutto in ordine${bioOn ? ' · sblocco con il telefono' : ''}`
    : securityHeadline(security);
  const notificationsSubtitle =
    remindersEnabled || eveningReminderEnabled
      ? [remindersEnabled && `Mattina ${hh(reminderHour)}`, eveningReminderEnabled && `Sera ${hh(eveningReminderHour)}`]
          .filter(Boolean)
          .join(' · ')
      : 'Spente';
  const themeLabel = THEME_OPTIONS.find(o => o.id === theme)?.short ?? '';
  const dataSubtitle = `${entries.length} ${entries.length === 1 ? 'pensiero' : 'pensieri'} · ${backupAt ? `backup ${timeAgo(backupAt)}` : 'nessun backup'}`;

  const renderMain = () => (
    <div className="animate-in fade-in duration-300 space-y-6 pb-4">
      <StickyHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 min-[360px]:gap-4 min-w-0">
            <button
              onClick={onBack}
              aria-label="Chiudi le impostazioni"
              className="p-2 -ml-2 text-primary hover:bg-surface-container/50 transition-colors active:scale-95 duration-200 rounded-full"
            >
              <ArrowLeft size={24} />
            </button>
            <h2 className="text-xl min-[360px]:text-2xl font-bold text-primary truncate">Impostazioni</h2>
          </div>
          <button
            onClick={onLogout}
            className="shrink-0 flex items-center gap-2 bg-surface-container-high text-on-surface px-3 min-[360px]:px-4 py-2 rounded-full text-sm font-bold hover:bg-surface-container-highest transition-colors active:scale-95"
          >
            <Lock size={16} />
            Blocca
          </button>
        </div>
      </StickyHeader>

      {/* Profilo */}
      <section className="flex items-center gap-5 pt-2">
        <div className="relative shrink-0">
          <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-primary/20 bg-surface-container-highest">
            {avatarUrl ? (
              <img src={avatarUrl} alt="Profilo" className="w-full h-full object-cover" />
            ) : (
              <DefaultAvatar />
            )}
          </div>
          <button
            onClick={triggerAvatarUpload}
            aria-label="Cambia foto profilo"
            className="absolute -bottom-2 -right-2 w-8 h-8 bg-primary text-on-primary rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
          >
            <Camera size={16} />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleAvatarUpload}
            accept="image/*"
            className="hidden"
          />
        </div>
        <div className="min-w-0 flex-1">
          {editingName ? (
            <form onSubmit={saveName} className="flex items-center gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={e => setNameDraft(e.target.value)}
                maxLength={MAX_NAME_LENGTH}
                autoFocus
                autoComplete="given-name"
                enterKeyHint="done"
                aria-label="Il tuo nome"
                placeholder="Il tuo nome"
                className="min-w-0 flex-1 bg-surface-container-highest text-on-surface text-xl font-bold px-4 py-2.5 rounded-xl border-0 focus:ring-2 focus:ring-primary outline-none"
              />
              <button
                type="submit"
                aria-label="Salva il nome"
                className="w-11 h-11 shrink-0 rounded-full bg-primary text-on-primary flex items-center justify-center active:scale-95 transition-transform"
              >
                <Check size={20} />
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                aria-label="Annulla"
                className="w-11 h-11 shrink-0 rounded-full bg-surface-container-highest text-on-surface-variant flex items-center justify-center active:scale-95 transition-transform"
              >
                <X size={20} />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={startEditingName}
              aria-label={profileName ? `Il tuo nome: ${profileName}. Tocca per cambiarlo` : 'Aggiungi il tuo nome'}
              className="max-w-full flex items-center gap-2 -ml-2 px-2 py-1 rounded-xl text-left hover:bg-surface-container/50 active:scale-[0.98] transition-all"
            >
              <span
                className={`line-clamp-2 break-words tracking-tight ${
                  profileName
                    ? `font-extrabold text-on-surface ${profileName.length > 12 ? 'text-2xl' : 'text-3xl'}`
                    : 'text-xl font-bold text-primary'
                }`}
              >
                {profileName || 'Aggiungi il tuo nome'}
              </span>
              <Pencil size={16} className="shrink-0 text-outline" aria-hidden="true" />
            </button>
          )}
          <p className="text-on-surface-variant tabular-nums">
            {entries.length} {entries.length === 1 ? 'pensiero' : 'pensieri'}
            {streak > 0 && ` · serie di ${streak} ${streak === 1 ? 'giorno' : 'giorni'}`}
          </p>
        </div>
      </section>

      {deferredPrompt && (
        <SettingsGroup>
          <SettingsRow
            icon={Smartphone}
            title="Installa app"
            subtitle="Accesso più rapido, anche offline"
            onClick={() => void handleInstallClick()}
          />
        </SettingsGroup>
      )}

      <SettingsGroup>
        <SettingsRow
          icon={Key}
          title="Sicurezza"
          subtitle={securitySubtitle}
          attention={!security.allGood}
          onClick={() => setPage('security')}
        />
        <SettingsRow icon={Bell} title="Notifiche" subtitle={notificationsSubtitle} onClick={() => setPage('notifications')} />
        <SettingsRow icon={Target} title="Obiettivo settimanale" subtitle={`${goal} check-in a settimana`} onClick={() => setPage('goal')} />
        <SettingsRow
          icon={MessageCircleHeart}
          title="Echi del Cuore"
          subtitle={hasGeminiKey() ? 'Chiave di Gemini impostata' : 'Serve una chiave di Gemini'}
          onClick={() => setPage('echoes')}
        />
        <SettingsRow
          icon={Palette}
          title="Aspetto e suoni"
          subtitle={`${themeLabel} · suoni ${soundEnabled() ? 'attivi' : 'spenti'}`}
          onClick={() => setPage('appearance')}
        />
        <SettingsRow icon={Database} title="Dati e backup" subtitle={dataSubtitle} onClick={() => setPage('data')} />
        <SettingsRow
          icon={Info}
          title="Informazioni e aggiornamenti"
          subtitle={`Versione ${APP_VERSION}`}
          onClick={() => setPage('about')}
        />
      </SettingsGroup>
    </div>
  );

  return (
    <div>
      {page === 'main' ? renderMain() : renderPage()}

      <ConfirmDialog
        open={pendingConfirm === 'clear'}
        title="Cancellare tutti i dati?"
        message="Diario, impostazioni, PIN, chat degli Echi e notifiche verranno eliminati, anche dal servizio online. Questa azione è irreversibile: esporta prima un backup se vuoi conservare il diario. Per confermare ti chiederemo il PIN."
        confirmLabel="Continua"
        destructive
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          setPendingConfirm(null);
          requirePin(
            'Cancella tutto',
            'Inserisci il PIN per confermare. Dopo, non si può tornare indietro.',
            handleClearAll,
          );
        }}
      />

      {/* Azioni delicate (cambio PIN, esportazioni, cancellazione): partono solo con il PIN attuale */}
      {pinGate && (
        <PinLock
          title={pinGate.title}
          subtitle={pinGate.subtitle}
          onCancel={() => setPinGate(null)}
          onUnlock={(_method, pin) => {
            const { run } = pinGate;
            setPinGate(null);
            run(pin);
          }}
        />
      )}

      {/* Cambio PIN dentro l'app: si sceglie il nuovo PIN e la chiave dei dati viene richiusa con quello */}
      {changingPin && (
        <PinLock
          isSetup
          title="Scegli un nuovo PIN"
          subtitle="Un codice a 6 cifre. Il vecchio smette di valere."
          onCancel={() => setChangingPin(false)}
          onUnlock={() => {
            setChangingPin(false);
            toast.success('PIN cambiato');
          }}
        />
      )}

      {/* La chiave di recupero: si mostra prima di cifrare, o quando se ne crea una nuova */}
      {recoveryFlow && (
        <RecoveryKeyDialog
          code={recoveryFlow.code}
          confirmLabel={recoveryFlow.confirmLabel}
          onConfirm={recoveryFlow.onConfirm}
          onCancel={recoveryFlow.onCancel}
        />
      )}

      <ConfirmDialog
        open={pendingConfirm === 'backup-first'}
        title="Prima fai un backup"
        message="Con la cifratura attiva, se perdi il PIN e la chiave di recupero i pensieri non si riaprono più. Esporta prima un backup: ti chiederemo il PIN."
        confirmLabel="Esporta ora"
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          setPendingConfirm(null);
          requirePin(
            'Esporta i dati',
            'Inserisci il PIN per creare il backup. Il file conterrà tutti i tuoi pensieri, non protetti.',
            handleExport,
          );
        }}
      />
    </div>
  );
}
