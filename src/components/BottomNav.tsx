import React from 'react';
import { motion } from 'motion/react';
import { 
  LayoutDashboard, 
  CalendarDays, 
  CheckSquare, 
  Timer, 
  Settings
} from 'lucide-react';
import { ActiveTab } from '../types';
import { playHapticClick } from '../services/soundService';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  highContrast?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  highContrast = false,
}) => {
  const tabs = [
    { id: 'dashboard' as ActiveTab, label: 'Today', icon: LayoutDashboard },
    { id: 'routine' as ActiveTab, label: 'Routine', icon: CalendarDays },
    { id: 'habits' as ActiveTab, label: 'Habits', icon: CheckSquare },
    { id: 'focus' as ActiveTab, label: 'Focus', icon: Timer },
    { id: 'settings' as ActiveTab, label: 'Settings', icon: Settings },
  ];

  return (
    <nav
      id="mobile-bottom-navigation"
      aria-label="Mobile Navigation"
      style={{
        transform: 'translate3d(0, 0, 0)',
        WebkitTransform: 'translate3d(0, 0, 0)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 0.5rem)',
      }}
      className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t transition-colors duration-200 ${
        highContrast
          ? 'bg-white dark:bg-black border-neutral-900 dark:border-white'
          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
      }`}
    >
      <div className="grid grid-cols-5 items-center px-1.5 py-1 max-w-md mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <motion.button
              key={tab.id}
              id={`mobile-tab-${tab.id}`}
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => {
                playHapticClick('crisp');
                onSelectTab(tab.id);
              }}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-colors duration-200 relative ${
                isActive
                  ? 'text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="mobile-nav-pill"
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 bg-[var(--accent-primary-soft)] rounded-xl -z-10"
                />
              )}

              <Icon className="w-5 h-5" />
              <span className="text-[10px] tracking-tight mt-0.5 leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
