import { Home, Book, CheckCircle2, MessageCircle, LineChart } from 'lucide-react';
import { motion } from 'motion/react';

export type Tab = 'home' | 'diary' | 'checkin' | 'echoes' | 'journey';

interface BottomNavProps {
  currentTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const SIDE_TABS = {
  left: [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'diary', icon: Book, label: 'Diario' },
  ],
  right: [
    { id: 'echoes', icon: MessageCircle, label: 'Echi' },
    { id: 'journey', icon: LineChart, label: 'Percorso' },
  ],
} as const;

export function BottomNav({ currentTab, onTabChange }: BottomNavProps) {
  const renderTab = ({ id, icon: Icon, label }: { id: Tab; icon: typeof Home; label: string }) => {
    const isActive = currentTab === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onTabChange(id)}
        aria-current={isActive ? 'page' : undefined}
        className={`relative flex-1 min-w-[44px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 transition-[color,transform] duration-200 active:scale-95 ${
          isActive ? 'text-primary' : 'text-on-surface-variant hover:text-primary'
        }`}
      >
        {/* Il segno della scheda attiva è uno solo e scivola da una scheda all'altra */}
        {isActive && (
          <motion.span
            layoutId="nav-pill"
            aria-hidden="true"
            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
            className="absolute inset-0 rounded-full bg-primary/15 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]"
          />
        )}
        <Icon size={22} strokeWidth={isActive ? 2.5 : 2} className="relative" />
        <span className={`relative whitespace-nowrap text-[10px] leading-none tracking-wide ${isActive ? 'font-bold' : 'font-medium'}`}>
          {label}
        </span>
      </button>
    );
  };

  const checkInActive = currentTab === 'checkin';

  return (
    <nav
      aria-label="Navigazione principale"
      className="fixed bottom-0 left-0 w-full z-50 flex justify-center pointer-events-none px-3"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}
    >
      <div className="glass w-full max-w-[400px] rounded-full border border-white/50 dark:border-white/10 shadow-[0_12px_32px_rgba(40,30,25,0.14),inset_0_1px_0_rgba(255,255,255,0.7)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.12)] pointer-events-auto relative">
        <div className="flex items-stretch justify-between gap-1 p-1.5">
          {SIDE_TABS.left.map(renderTab)}

          {/* Il check-in è l'azione di ogni giorno: sta al centro, in rilievo sopra la barra */}
          <div className="flex-1 min-w-[64px] relative flex flex-col items-center justify-end">
            <button
              type="button"
              onClick={() => onTabChange('checkin')}
              aria-label="Check-in"
              aria-current={checkInActive ? 'page' : undefined}
              className={`absolute -top-7 left-1/2 -translate-x-1/2 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-primary-soft text-on-primary flex items-center justify-center border-4 border-surface shadow-[0_8px_20px_rgba(140,78,55,0.35)] transition-transform duration-200 active:scale-90 ${
                checkInActive ? 'ring-4 ring-primary/25' : ''
              }`}
            >
              <CheckCircle2 size={26} strokeWidth={2.4} />
            </button>
            <span
              aria-hidden="true"
              className={`whitespace-nowrap text-[10px] leading-none tracking-wide pb-2 ${checkInActive ? 'font-bold text-primary' : 'font-medium text-on-surface-variant'}`}
            >
              Check-in
            </span>
          </div>

          {SIDE_TABS.right.map(renderTab)}
        </div>
      </div>
    </nav>
  );
}
