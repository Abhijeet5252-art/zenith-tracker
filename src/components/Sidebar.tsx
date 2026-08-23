import React from 'react';
import { motion } from 'motion/react';
import { ActiveTab, UserProfile } from '../types';
import { 
  LayoutDashboard, 
  Clock, 
  Grid3X3, 
  BarChart3, 
  Settings, 
  Flame, 
  Moon, 
  Sun, 
  Contrast,
  Compass,
  Brain,
  User,
  LogOut,
  Sparkles,
  Crown,
  Globe
} from 'lucide-react';
import { isAdminUser } from '../services/authService';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  highContrast: boolean;
  onToggleContrast: () => void;
  currentUser: UserProfile | null;
  onOpenAuthModal: () => void;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  highContrast,
  onToggleContrast,
  currentUser,
  onOpenAuthModal,
  onLogout,
}) => {
  const isAdmin = isAdminUser(currentUser);

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'routine', label: "Today's Routine", icon: Clock },
    { id: 'focus', label: 'Focus & Timer', icon: Brain, badge: 'Live' },
    { id: 'coach', label: 'AI Coach & Search', icon: Sparkles, badge: 'Gemini' },
    { id: 'habits', label: 'Monthly Habits', icon: Grid3X3 },
    { id: 'analytics', label: 'Performance Analytics', icon: BarChart3 },
    { id: 'public_profile', label: 'Public Vanity Ledger', icon: Globe, badge: 'Public' },
    ...(isAdmin ? [{ id: 'admin' as ActiveTab, label: 'Admin Portal', icon: Crown, badge: '👑' }] : []),
    { id: 'settings', label: 'Settings & Data', icon: Settings },
  ];

  return (
    <aside className={`w-full md:w-64 shrink-0 flex flex-col justify-between p-4 md:p-6 border-b md:border-b-0 md:border-r transition-all duration-300 ${
      highContrast 
        ? 'bg-white dark:bg-black border-slate-400 dark:border-slate-700' 
        : 'bg-white/85 dark:bg-[#090e1a]/90 backdrop-blur-xl border-slate-200/80 dark:border-white/10 shadow-xs'
    }`}>
      <div className="space-y-6">
        {/* Brand Logo & Title */}
        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="flex items-center gap-3 px-2 cursor-pointer select-none"
          onClick={() => onSelectTab('dashboard')}
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500 via-indigo-600 to-sky-500 flex items-center justify-center text-white shadow-lg shadow-cyan-500/25 ring-1 ring-white/20">
            <Compass className="w-5 h-5 stroke-[2.4]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                Zenith Tracker
              </h1>
              <span className="px-1.5 py-0.5 text-[9px] uppercase font-bold tracking-wider bg-cyan-100 dark:bg-cyan-950/90 text-cyan-700 dark:text-cyan-300 border border-cyan-200/60 dark:border-cyan-800/60 rounded-md">
                Pro
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium">
              Discipline & Productivity
            </p>
          </div>
        </motion.div>

        {/* Navigation links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isAdminTab = item.id === 'admin';

            return (
              <motion.button
                key={item.id}
                id={`nav-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.98 }}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-200 ${
                  isActive
                    ? 'text-white'
                    : isAdminTab
                    ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/10'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/50'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-nav-pill"
                    className={`absolute inset-0 rounded-xl shadow-md ${
                      isAdminTab 
                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 shadow-amber-500/25 ring-1 ring-amber-400/30'
                        : 'bg-gradient-to-r from-cyan-500 to-indigo-600 shadow-cyan-500/25 ring-1 ring-cyan-400/30'
                    }`}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-3 w-full">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : isAdminTab ? 'text-amber-500' : 'text-slate-400 dark:text-slate-300'}`} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className={`ml-auto text-[10px] px-1.5 py-0.5 rounded font-bold border ${
                      isAdminTab
                        ? 'bg-amber-400/20 text-amber-300 border-amber-300/30'
                        : 'bg-cyan-400/20 text-cyan-300 border-cyan-300/30'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </span>
              </motion.button>
            );
          })}
        </nav>
      </div>

      {/* User Profile & Footer Controls */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
        {/* User Profile Card */}
        {currentUser ? (
          <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
            <button
              onClick={onOpenAuthModal}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80 transition-opacity flex-1"
              title="Click to view Profile & Switch Accounts"
            >
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full object-cover border border-cyan-500/40 shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                  {currentUser.name[0]}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                  {currentUser.name}
                </p>
                <div className="flex items-center gap-1.5 truncate">
                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                    {currentUser.accountType || currentUser.tier}
                  </span>
                  <span className="text-[9px] text-slate-400 font-mono truncate">
                    {currentUser.id.slice(0, 10)}
                  </span>
                </div>
              </div>
            </button>

            <button
              onClick={onLogout}
              className="p-1.5 text-slate-400 hover:text-red-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors ml-1"
              title="Sign Out / Switch Profile"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onOpenAuthModal}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-cyan-500/20 hover:opacity-95 transition-opacity"
          >
            <User className="w-3.5 h-3.5" />
            <span>Sign In / Register</span>
          </motion.button>
        )}

        {/* Theme & High Contrast Toggles */}
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Theme
          </span>
          <div className="flex items-center gap-1.5">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onToggleTheme}
              id="theme-toggle-button"
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all shadow-xs"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-cyan-600" />}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onToggleContrast}
              id="contrast-toggle-button"
              className={`p-2 rounded-xl transition-all shadow-xs ${
                highContrast
                  ? 'bg-purple-600 text-white ring-2 ring-purple-400'
                  : 'bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Toggle High Contrast"
            >
              <Contrast className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        <div className="px-3 py-2 rounded-xl bg-slate-100/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800/80 text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
            Protocol Streak
          </span>
          <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
            {currentUser?.currentStreak || 18} Days
          </span>
        </div>
      </div>
    </aside>
  );
};

