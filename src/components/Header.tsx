import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  User, 
  Search,
  Sun,
  Moon,
  WifiOff,
} from 'lucide-react';
import { UserProfile } from '../types';
import { LiveClockBadge } from './LiveClockBadge';

interface HeaderProps {
  currentDate: string; // "YYYY-MM-DD"
  selectedMonth: string; // "YYYY-MM"
  onMonthChange: (newMonth: string) => void;
  onDateChange: (newDate: string) => void;
  highContrast: boolean;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  currentUser?: UserProfile | null;
  timezoneId?: string;
  onTimezoneChange?: (newTz: string) => void;
  onMidnightRollover?: (newDateStr: string, newMonthStr: string) => void;
  onOpenAuthModal?: () => void;
  onOpenFocusTimer?: () => void;
  onOpenCommandMenu?: () => void;
  onOpenWeeklyReport?: () => void;
  onOpenPublicProfile?: () => void;
  isPwaInstallable?: boolean;
  onInstallPwa?: () => void;
  onOpenAndroidInstallModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentDate,
  selectedMonth,
  onMonthChange,
  onDateChange,
  highContrast,
  theme = 'dark',
  onToggleTheme,
  currentUser,
  timezoneId = 'local',
  onTimezoneChange,
  onMidnightRollover,
  onOpenAuthModal,
  onOpenFocusTimer,
  onOpenCommandMenu,
  onOpenWeeklyReport,
  onOpenPublicProfile,
  isPwaInstallable,
  onInstallPwa,
  onOpenAndroidInstallModal,
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(() => typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const [yearStr, monthStr] = selectedMonth.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);

  const handlePrevMonth = () => {
    let newYear = year;
    let newMonth = month - 1;
    if (newMonth < 1) {
      newMonth = 12;
      newYear -= 1;
    }
    const formatted = `${newYear}-${String(newMonth).padStart(2, '0')}`;
    onMonthChange(formatted);
  };

  const handleNextMonth = () => {
    let newYear = year;
    let newMonth = month + 1;
    if (newMonth > 12) {
      newMonth = 1;
      newYear += 1;
    }
    const formatted = `${newYear}-${String(newMonth).padStart(2, '0')}`;
    onMonthChange(formatted);
  };

  const monthDateObj = new Date(year, month - 1, 1);
  const monthName = monthDateObj.toLocaleString('default', { month: 'long', year: 'numeric' });

  const surfaceClass = highContrast
    ? 'bg-white dark:bg-black border border-neutral-900 dark:border-neutral-200'
    : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)]';

  return (
    <header className="pb-5 border-b border-[var(--border-hairline)]">
      <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-4">
        {/* Left Zone: Month Selector, Date Picker, Live Clock & Command Trigger */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className={`flex items-center rounded-xl p-1 ${surfaceClass}`}>
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-inset)] transition-colors duration-200"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-3 py-1 text-xs font-semibold text-[var(--text-primary)] min-w-[120px] text-center whitespace-nowrap tabular-nums">
              {monthName}
            </div>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-inset)] transition-colors duration-200"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Date Picker */}
          <div className={`flex items-center gap-2 rounded-xl px-3 py-1.5 ${surfaceClass}`}>
            <CalendarIcon className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <input
              type="date"
              value={currentDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="bg-transparent text-xs font-medium text-[var(--text-secondary)] focus:outline-hidden font-mono tabular-nums cursor-pointer"
            />
          </div>

          {/* Live Precision Clock */}
          {onTimezoneChange && (
            <LiveClockBadge
              timezoneId={timezoneId}
              onTimezoneChange={onTimezoneChange}
              onMidnightRollover={onMidnightRollover}
              currentAppDate={currentDate}
              onDateChange={onDateChange}
            />
          )}

          {/* Global Command Menu Trigger (Cmd + K) */}
          {onOpenCommandMenu && (
            <button
              onClick={onOpenCommandMenu}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-200 whitespace-nowrap shrink-0 ${surfaceClass}`}
              title="Open Global Command Palette (Cmd + K or Ctrl + K)"
            >
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-[var(--text-muted)] bg-[var(--bg-inset)] rounded">
                ⌘K
              </kbd>
            </button>
          )}
        </div>

        {/* Right Zone: Quiet Text Quick-Launch Links + Compact Status + Profile */}
        <div className="flex items-center gap-4 lg:gap-5 flex-wrap">
          {!isOnline && (
            <span
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-amber)] whitespace-nowrap"
              title="Offline Mode — changes saved locally"
            >
              <WifiOff className="w-3.5 h-3.5" />
              <span>Offline</span>
            </span>
          )}

          {/* Quiet Text Quick-Launch Links */}
          <nav aria-label="Quick utilities" className="hidden md:flex items-center gap-5 text-xs font-medium text-[var(--text-muted)]">
            {onOpenFocusTimer && (
              <button
                onClick={onOpenFocusTimer}
                className="hover:text-[var(--accent-primary)] transition-colors duration-200 whitespace-nowrap shrink-0"
              >
                Focus Engine
              </button>
            )}
            {onOpenWeeklyReport && (
              <button
                onClick={onOpenWeeklyReport}
                className="hover:text-[var(--text-primary)] transition-colors duration-200 whitespace-nowrap shrink-0"
              >
                Weekly Report
              </button>
            )}
            {onOpenPublicProfile && (
              <button
                onClick={onOpenPublicProfile}
                className="hover:text-[var(--text-primary)] transition-colors duration-200 whitespace-nowrap shrink-0"
              >
                Public Profile
              </button>
            )}
            {(isPwaInstallable || onOpenAndroidInstallModal) && (
              <button
                onClick={isPwaInstallable && onInstallPwa ? onInstallPwa : onOpenAndroidInstallModal}
                className="hover:text-[var(--text-primary)] transition-colors duration-200 whitespace-nowrap shrink-0"
              >
                {isPwaInstallable ? 'Install App' : 'Mobile App'}
              </button>
            )}
          </nav>

          <div className="hidden md:block h-4 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

          {/* Theme Toggle */}
          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              id="header-theme-toggle"
              className={`p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-200 ${surfaceClass}`}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          )}

          {/* User Profile Control */}
          {currentUser ? (
            <button
              onClick={onOpenAuthModal}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--text-secondary)] flex items-center gap-2 hover:border-[var(--border-strong)] transition-colors duration-200 whitespace-nowrap shrink-0 ${surfaceClass}`}
            >
              {currentUser.avatar && (currentUser.avatar.startsWith('http') || currentUser.avatar.startsWith('data:') || currentUser.avatar.includes('/')) ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-5 h-5 rounded-full object-cover shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-5 h-5 rounded-full bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] font-semibold text-[10px] flex items-center justify-center shrink-0">
                  {currentUser.avatar || currentUser.name[0]}
                </div>
              )}
              <span className="hidden sm:inline font-medium text-[var(--text-primary)]">
                {currentUser.name.split(' ')[0]}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[var(--accent-amber)]">
                {currentUser.currentStreak}d
              </span>
            </button>
          ) : (
            <button
              onClick={onOpenAuthModal}
              className="px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-xs font-semibold flex items-center gap-1.5 transition-colors duration-200 whitespace-nowrap shrink-0"
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
