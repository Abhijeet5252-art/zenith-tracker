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
  Globe,
  Smartphone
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
  onOpenAndroidInstallModal?: () => void;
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
  onOpenAndroidInstallModal,
}) => {
  const isAdmin = isAdminUser(currentUser);

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'routine', label: "Today's Routine", icon: Clock },
    { id: 'focus', label: 'Focus & Timer', icon: Brain },
    { id: 'habits', label: 'Monthly Habits', icon: Grid3X3 },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'coach', label: 'AI Coach', icon: Sparkles },
    { id: 'public_profile', label: 'Public Profile', icon: Globe },
    ...(isAdmin ? [{ id: 'admin' as ActiveTab, label: 'Admin Portal', icon: Crown }] : []),
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside
      className={`w-full md:w-64 shrink-0 flex flex-col justify-between p-6 md:p-7 border-b md:border-b-0 md:border-r transition-colors duration-200 ${
        highContrast
          ? 'bg-white dark:bg-black border-neutral-900 dark:border-neutral-200'
          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
      }`}
    >
      <div className="space-y-8">
        {/* Brand Wordmark */}
        <div
          className="flex items-center gap-3 px-2 cursor-pointer select-none"
          onClick={() => onSelectTab('dashboard')}
        >
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--accent-primary)] shrink-0">
            <Compass className="w-5 h-5 stroke-[1.8]" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display font-semibold text-base tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              Zenith Tracker
            </h1>
            <p className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
              Daily discipline workspace
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isAdminTab = item.id === 'admin';

            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200 whitespace-nowrap ${
                  isActive
                    ? isAdminTab
                      ? 'text-[var(--accent-amber)] font-semibold'
                      : 'text-[var(--accent-primary)] font-semibold'
                    : isAdminTab
                    ? 'text-[var(--accent-amber)] opacity-80 hover:opacity-100 hover:bg-[var(--accent-amber-soft)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-inset)]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-nav-pill"
                    className={`absolute inset-0 rounded-xl border ${
                      isAdminTab
                        ? 'bg-[var(--accent-amber-soft)] border-[var(--accent-amber)]/25'
                        : 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/25'
                    }`}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-3 w-full">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? isAdminTab
                          ? 'text-[var(--accent-amber)]'
                          : 'text-[var(--accent-primary)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Controls */}
      <div className="pt-6 border-t border-[var(--border-hairline)] space-y-4">
        {onOpenAndroidInstallModal && (
          <button
            onClick={onOpenAndroidInstallModal}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] text-xs font-medium transition-colors duration-200 whitespace-nowrap"
          >
            <span className="flex items-center gap-2">
              <Smartphone className="w-3.5 h-3.5 text-[var(--text-muted)]" />
              <span>Mobile App</span>
            </span>
            <span className="text-[11px] font-semibold text-[var(--accent-primary)]">Install</span>
          </button>
        )}

        {/* User Profile Card */}
        {currentUser ? (
          <div className="p-2.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex items-center justify-between">
            <button
              onClick={onOpenAuthModal}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80 transition-opacity flex-1"
              title="Profile & Switch Accounts"
            >
              {currentUser.avatar && (currentUser.avatar.startsWith('http') || currentUser.avatar.startsWith('data:') || currentUser.avatar.includes('/')) ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] font-semibold text-xs flex items-center justify-center shrink-0">
                  {currentUser.name[0]}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {currentUser.name}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] truncate capitalize">
                  {currentUser.accountType || currentUser.tier}
                </p>
              </div>
            </button>

            <button
              onClick={onLogout}
              className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 rounded-lg transition-colors ml-1"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={onOpenAuthModal}
            className="w-full py-2.5 px-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-xs font-semibold flex items-center justify-center gap-2 transition-colors duration-200"
          >
            <User className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}

        {/* Theme & Contrast Row */}
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Appearance
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleTheme}
              id="theme-toggle-button"
              className="p-2 rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-200"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={onToggleContrast}
              id="contrast-toggle-button"
              className={`p-2 rounded-xl border transition-colors duration-200 ${
                highContrast
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] border-[var(--accent-primary)]'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
              title="Toggle High Contrast"
            >
              <Contrast className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Quiet Streak Summary */}
        <div className="px-3.5 py-2.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-xs text-[var(--text-muted)] flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Streak</span>
          </span>
          <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
            {currentUser?.currentStreak || 1} days
          </span>
        </div>
      </div>
    </aside>
  );
};
