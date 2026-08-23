import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  Quote, 
  Flame, 
  Brain, 
  User, 
  Radio,
  Search,
  Shield,
  Medal,
  Zap,
  Crown,
  Download,
  Sun,
  Moon,
  WifiOff,
  Github,
  BarChart3,
  Globe
} from 'lucide-react';
import { MOTIVATIONAL_AFFIRMATIONS } from '../data';
import { UserProfile } from '../types';
import { getLevelProgress } from '../lib/gamification';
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
  onOpenEmbedBadges?: () => void;
  onOpenPublicProfile?: () => void;
  isPwaInstallable?: boolean;
  onInstallPwa?: () => void;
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
  onOpenEmbedBadges,
  onOpenPublicProfile,
  isPwaInstallable,
  onInstallPwa,
}) => {
  const [affirmationIndex, setAffirmationIndex] = useState(0);
  const [showGamificationDetails, setShowGamificationDetails] = useState(false);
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
  const month = parseInt(monthStr, 10); // 1 to 12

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

  const activeAffirmation = MOTIVATIONAL_AFFIRMATIONS[affirmationIndex % MOTIVATIONAL_AFFIRMATIONS.length];

  const handleCycleAffirmation = () => {
    setAffirmationIndex((prev) => (prev + 1) % MOTIVATIONAL_AFFIRMATIONS.length);
  };

  // Gamification stats
  const levelProgress = getLevelProgress(typeof currentUser?.xp === 'number' ? currentUser.xp : 0);

  const getRankIcon = (rank: string) => {
    switch (rank) {
      case 'Zenith Master':
        return <Crown className="w-3.5 h-3.5 text-amber-400" />;
      case 'Monk Mode':
        return <Flame className="w-3.5 h-3.5 text-purple-400" />;
      case 'High Performer':
        return <Zap className="w-3.5 h-3.5 text-emerald-400" />;
      case 'Disciplined':
        return <Medal className="w-3.5 h-3.5 text-amber-400" />;
      case 'Apprentice':
        return <Sparkles className="w-3.5 h-3.5 text-sky-400" />;
      default:
        return <Shield className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  return (
    <header className="space-y-4">
      {/* Top Bar with Live Month/Year Picker, Command Trigger & Gamification Badge */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        {/* Left: Month Selector & Quick Date Picker */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center bg-white/90 dark:bg-[#0b1329]/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-1 shadow-xs">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handlePrevMonth}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </motion.button>
            <div className="px-3.5 py-1 text-sm font-bold text-slate-900 dark:text-white font-sans min-w-[130px] text-center tracking-tight">
              {monthName}
            </div>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleNextMonth}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>

          {/* Quick Date picker */}
          <div className="flex items-center gap-2 bg-white/90 dark:bg-[#0b1329]/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 rounded-2xl px-3.5 py-2 shadow-xs">
            <CalendarIcon className="w-4 h-4 text-cyan-500" />
            <input
              type="date"
              value={currentDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-hidden font-mono cursor-pointer"
            />
          </div>

          {/* Live Precision Clock & Timezone Switcher */}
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
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={onOpenCommandMenu}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-[#0b1329]/90 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200/80 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 text-xs font-semibold transition-all shadow-xs"
              title="Open Global Command Palette (Cmd + K or Ctrl + K)"
            >
              <Search className="w-3.5 h-3.5 text-cyan-500" />
              <span className="hidden sm:inline">Commands</span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md">
                ⌘K
              </kbd>
            </motion.button>
          )}
        </div>

        {/* Right: Gamification XP & Level Badge + Focus Timer + User Profile + Offline Indicator */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Offline Mode Indicator Badge */}
          {!isOnline && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-semibold shadow-xs"
              title="You are currently offline. All state updates are preserved locally in your offline-first encrypted storage."
            >
              <WifiOff className="w-3.5 h-3.5 animate-pulse" />
              <span className="hidden sm:inline">Offline Mode</span>
            </motion.div>
          )}

          {/* Gamification Level & XP HUD Badge */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowGamificationDetails(!showGamificationDetails)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-slate-900/90 via-[#0c162e]/90 to-slate-900/90 text-white border border-cyan-500/30 hover:border-cyan-400 shadow-md shadow-cyan-500/10 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <div className="p-1 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-400/30">
                  {getRankIcon(levelProgress.rankInfo.rank)}
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-black text-white">
                      Lvl {levelProgress.currentLevel}
                    </span>
                    <span className="text-[10px] font-bold text-cyan-400">
                      {levelProgress.rankInfo.rank}
                    </span>
                  </div>
                  <div className="w-20 sm:w-24 bg-slate-800 h-1 rounded-full overflow-hidden mt-0.5">
                    <div
                      className="bg-gradient-to-r from-cyan-400 to-indigo-400 h-full rounded-full"
                      style={{ width: `${levelProgress.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </motion.button>

            {/* Gamification Level Dropdown Card */}
            <AnimatePresence>
              {showGamificationDetails && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 w-72 p-4 rounded-3xl bg-slate-900/95 dark:bg-[#090e1c]/95 border border-slate-700 shadow-2xl backdrop-blur-xl text-white z-50 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-400/30">
                        {getRankIcon(levelProgress.rankInfo.rank)}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">
                          {levelProgress.rankInfo.title}
                        </h4>
                        <span className="text-[10px] text-cyan-400 font-semibold">
                          Tier: Level {levelProgress.currentLevel}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-amber-400">
                      {typeof currentUser?.xp === 'number' ? currentUser.xp : 0} XP
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>Next Level Progress</span>
                      <span className="font-mono text-cyan-400">
                        {levelProgress.xpInCurrentLevel} / {levelProgress.xpNeededForNextLevel} XP ({levelProgress.progressPercent}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-cyan-400 to-indigo-500 h-full rounded-full"
                        style={{ width: `${levelProgress.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 text-[11px] text-slate-300 space-y-1">
                    <p className="font-semibold text-white flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-cyan-400" /> XP Award Triggers:
                    </p>
                    <ul className="text-[10px] text-slate-400 space-y-0.5 pl-2 list-disc">
                      <li>+50 XP per routine block completed</li>
                      <li>+15 XP per habit marked</li>
                      <li>+100 XP per 7-day streak milestone</li>
                      <li>+250 XP for 100% daily execution</li>
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* PWA Install Button when installable */}
          {isPwaInstallable && onInstallPwa && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onInstallPwa}
              className="px-3 py-1.5 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all"
              title="Install Zenith Tracker as native App"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Install App</span>
            </motion.button>
          )}

          {/* Weekly Retrospective Exporter Trigger */}
          {onOpenWeeklyReport && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onOpenWeeklyReport}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 text-xs font-bold shadow-xs transition-all"
              title="Open Weekly Retrospective Report & Notion Exporter"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Weekly Report</span>
            </motion.button>
          )}

          {/* GitHub Embed Badges Trigger */}
          {onOpenEmbedBadges && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onOpenEmbedBadges}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold shadow-xs transition-all"
              title="Generate GitHub Embed Badges"
            >
              <Github className="w-3.5 h-3.5 text-cyan-500" />
              <span>SVG Badge</span>
            </motion.button>
          )}

          {/* Public Profile Trigger */}
          {onOpenPublicProfile && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onOpenPublicProfile}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold shadow-xs transition-all"
              title="View Public Vanity Accountability Profile"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Public Profile</span>
            </motion.button>
          )}

          {/* Focus Timer Launch Button */}
          {onOpenFocusTimer && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onOpenFocusTimer}
              className="px-3.5 py-2 rounded-2xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 text-xs font-bold text-cyan-600 dark:text-cyan-400 flex items-center gap-1.5 transition-all shadow-xs"
            >
              <Brain className="w-4 h-4" />
              <span className="hidden sm:inline">Focus Engine</span>
            </motion.button>
          )}

          {/* Theme Quick Switcher in Header */}
          {onToggleTheme && (
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={onToggleTheme}
              id="header-theme-toggle"
              className="p-2 rounded-2xl bg-white/90 dark:bg-[#0b1329]/90 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200/80 dark:border-slate-800/80 text-slate-700 dark:text-slate-200 transition-all shadow-xs"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-cyan-600" />
              )}
            </motion.button>
          )}

          {/* User Profile Button */}
          {currentUser ? (
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={onOpenAuthModal}
              className="px-3 py-1.5 rounded-2xl bg-white/90 dark:bg-[#0b1329]/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2 hover:border-cyan-500/40 transition-all shadow-xs"
            >
              {currentUser.avatar && (currentUser.avatar.startsWith('http') || currentUser.avatar.startsWith('data:') || currentUser.avatar.includes('/')) ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-6 h-6 rounded-full object-cover border border-cyan-500/40 shrink-0 shadow-xs"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white font-bold text-[10px] flex items-center justify-center shadow-xs">
                  {currentUser.avatar || currentUser.name[0]}
                </div>
              )}
              <span className="hidden sm:inline font-bold text-slate-800 dark:text-slate-200">
                {currentUser.name.split(' ')[0]}
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-500 text-[10px] font-bold">
                {currentUser.currentStreak}d 🔥
              </span>
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onOpenAuthModal}
              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-cyan-500/20 hover:opacity-95 transition-opacity"
            >
              <User className="w-4 h-4" />
              <span>Sign In</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Daily Motivational Affirmation Card */}
      <motion.div
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        onClick={handleCycleAffirmation}
        className={`group p-4 sm:p-5 rounded-3xl border transition-all duration-300 cursor-pointer select-none ${
          highContrast
            ? 'bg-white dark:bg-black border-slate-400 dark:border-slate-600'
            : 'bg-gradient-to-r from-cyan-50/70 via-sky-50/40 to-indigo-50/70 dark:from-[#081b2f]/60 dark:via-[#0b1329]/70 dark:to-[#150d30]/60 backdrop-blur-md border-cyan-200/60 dark:border-cyan-900/40 hover:border-cyan-400/60 dark:hover:border-cyan-500/50 shadow-xl'
        }`}
        title="Click to cycle daily affirmation"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-2xl bg-white dark:bg-slate-800/90 text-cyan-600 dark:text-cyan-400 shadow-xs shrink-0 border border-cyan-100 dark:border-cyan-900/60">
              <Quote className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300 bg-cyan-100/80 dark:bg-cyan-950/80 border border-cyan-200/60 dark:border-cyan-800/60 px-2 py-0.5 rounded-md">
                  {activeAffirmation.tag}
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400">Click to rotate principle</span>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={activeAffirmation.quote}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="text-sm font-medium text-slate-800 dark:text-slate-200 italic leading-relaxed"
                >
                  "{activeAffirmation.quote}"
                </motion.p>
              </AnimatePresence>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                — {activeAffirmation.author}
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-slate-600 dark:text-slate-400 group-hover:text-cyan-500 transition-colors text-xs font-semibold shrink-0 pt-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next</span>
          </div>
        </div>
      </motion.div>
    </header>
  );
};
