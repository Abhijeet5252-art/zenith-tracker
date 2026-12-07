import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ActiveTab, HabitItem, RoutineTask, UserProfile, DayHabitState } from '../types';
import { 
  Search, 
  Clock, 
  LayoutDashboard, 
  Grid3X3, 
  BarChart3, 
  Settings, 
  Brain, 
  Moon, 
  Sun, 
  Contrast, 
  CheckCircle2, 
  Plus, 
  Flame, 
  ShieldCheck, 
  Sparkles, 
  X, 
  ArrowRight,
  Zap,
  Play,
  RotateCcw,
  Crown,
  Globe,
  Github,
  FileText,
  Smartphone
} from 'lucide-react';
import { isAdminUser } from '../services/authService';

interface CommandItem {
  id: string;
  category: 'Navigation' | 'Habits' | 'Focus & Timer' | 'Schedule' | 'Preferences & System';
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor?: string;
  badge?: string;
  action: () => void;
}

interface CommandMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab?: ActiveTab;
  onNavigateTab: (tab: ActiveTab) => void;
  habits?: HabitItem[];
  habitData?: { [habitId: string]: DayHabitState };
  currentDay?: number;
  onToggleHabitDay?: (habitId: string, day: number) => void;
  onOpenFocusTimer?: (taskId?: string) => void;
  onAddNewTask?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  highContrast?: boolean;
  onToggleContrast?: () => void;
  currentUser?: UserProfile | null;
  onOpenAuthModal?: () => void;
  onOpenWeeklyReport?: () => void;
  onOpenAndroidInstallModal?: () => void;
}

export const CommandMenu: React.FC<CommandMenuProps> = ({
  isOpen,
  onClose,
  activeTab = 'dashboard',
  onNavigateTab,
  habits = [],
  habitData = {},
  currentDay = 1,
  onToggleHabitDay,
  onOpenFocusTimer,
  onAddNewTask,
  theme = 'dark',
  onToggleTheme,
  highContrast = false,
  onToggleContrast,
  currentUser = null,
  onOpenAuthModal,
  onOpenWeeklyReport,
  onOpenAndroidInstallModal,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Build command list dynamically
  const commands: CommandItem[] = [
    // Navigation
    {
      id: 'nav-dashboard',
      category: 'Navigation',
      title: 'Go to Dashboard',
      subtitle: 'Overview, Live Protocol & Key Metrics',
      icon: LayoutDashboard,
      action: () => {
        onNavigateTab('dashboard');
        onClose();
      },
    },
    {
      id: 'nav-routine',
      category: 'Navigation',
      title: "Go to Today's Routine",
      subtitle: 'Manage time blocks and calendar schedule',
      icon: Clock,
      action: () => {
        onNavigateTab('routine');
        onClose();
      },
    },
    {
      id: 'nav-focus',
      category: 'Navigation',
      title: 'Launch Focus Timer Engine',
      subtitle: 'Pomodoro timer with ambient sound generators',
      icon: Brain,
      iconColor: 'text-[var(--accent-primary)]',
      action: () => {
        onOpenFocusTimer();
        onClose();
      },
    },
    {
      id: 'nav-coach',
      category: 'Navigation',
      title: 'Open AI Coach & Search Grounding',
      subtitle: 'Gemini-powered productivity coach with real-time web search grounding',
      icon: Sparkles,
      iconColor: 'text-[var(--accent-primary)]',
      badge: 'Gemini 3.5',
      action: () => {
        onNavigateTab('coach');
        onClose();
      },
    },
    {
      id: 'nav-habits',
      category: 'Navigation',
      title: 'Go to 31-Day Habit Matrix',
      subtitle: 'Monthly tracking grid and consistency rates',
      icon: Grid3X3,
      action: () => {
        onNavigateTab('habits');
        onClose();
      },
    },
    {
      id: 'nav-analytics',
      category: 'Navigation',
      title: 'Go to Performance Analytics',
      subtitle: '365-day heatmap, insights, and category breakdown',
      icon: BarChart3,
      action: () => {
        onNavigateTab('analytics');
        onClose();
      },
    },
    {
      id: 'nav-public-profile',
      category: 'Navigation',
      title: 'View Public Accountability Profile',
      subtitle: 'Read-only anonymized accountability ledger',
      icon: Globe,
      iconColor: 'text-[var(--accent-primary)]',
      badge: 'Public',
      action: () => {
        onNavigateTab('public_profile');
        onClose();
      },
    },
    {
      id: 'action-weekly-report',
      category: 'Preferences & System',
      title: 'Open Weekly Retrospective & Notion Exporter',
      subtitle: 'Generate structured markdown review or printable PDF',
      icon: FileText,
      iconColor: 'text-[var(--accent-amber)]',
      badge: 'Report',
      action: () => {
        if (onOpenWeeklyReport) onOpenWeeklyReport();
        else onNavigateTab('settings');
        onClose();
      },
    },
    {
      id: 'nav-settings',
      category: 'Navigation',
      title: 'Go to Settings & Data',
      subtitle: 'Import/export data, PWA install & profile config',
      icon: Settings,
      action: () => {
        onNavigateTab('settings');
        onClose();
      },
    },
    ...(isAdminUser(currentUser) ? [{
      id: 'nav-admin',
      category: 'Navigation' as const,
      title: 'Open Admin User Directory & Security Portal',
      subtitle: 'Root admin console: Manage accounts & delete workspaces',
      icon: Crown,
      iconColor: 'text-[var(--accent-amber)]',
      badge: 'Admin Only',
      action: () => {
        onNavigateTab('admin');
        onClose();
      },
    }] : []),

    // Quick Habit Toggles for Today
    ...habits.map((h) => {
      const isChecked = !!habitData[h.id]?.[currentDay];
      return {
        id: `habit-${h.id}`,
        category: 'Habits' as const,
        title: `${isChecked ? 'Uncheck' : 'Check'} Habit: ${h.name}`,
        subtitle: `Day ${currentDay} • Target: ${h.targetDays}d/mo`,
        icon: CheckCircle2,
        iconColor: isChecked ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]',
        badge: isChecked ? 'Completed' : 'Pending',
        action: () => {
          onToggleHabitDay(h.id, currentDay);
          onClose();
        },
      };
    }),

    // Schedule actions
    {
      id: 'action-add-task',
      category: 'Schedule',
      title: 'Add New Routine Time Block',
      subtitle: 'Schedule deep work, study, or health block for today',
      icon: Plus,
      iconColor: 'text-[var(--accent-primary)]',
      action: () => {
        if (onAddNewTask) onAddNewTask();
        else onNavigateTab('routine');
        onClose();
      },
    },

    // Focus & Timer actions
    {
      id: 'timer-pomodoro-25',
      category: 'Focus & Timer',
      title: 'Start 25-Min Deep Focus Pomodoro',
      subtitle: 'Launch laser focus session',
      icon: Zap,
      iconColor: 'text-[var(--accent-amber)]',
      action: () => {
        onOpenFocusTimer();
        onClose();
      },
    },
    {
      id: 'timer-break-5',
      category: 'Focus & Timer',
      title: 'Start 5-Min Recovery Break',
      subtitle: 'Reset cognitive load with guided audio',
      icon: Play,
      iconColor: 'text-[var(--accent-primary)]',
      action: () => {
        onOpenFocusTimer();
        onClose();
      },
    },

    // Preferences & System
    {
      id: 'pref-toggle-theme',
      category: 'Preferences & System',
      title: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
      subtitle: 'Toggle application theme appearance',
      icon: theme === 'dark' ? Sun : Moon,
      iconColor: 'text-[var(--accent-amber)]',
      action: () => {
        onToggleTheme();
        onClose();
      },
    },
    {
      id: 'pref-toggle-contrast',
      category: 'Preferences & System',
      title: `Toggle High Contrast Mode (${highContrast ? 'Active' : 'Off'})`,
      subtitle: 'Enhance visual borders and readability',
      icon: Contrast,
      iconColor: 'text-[var(--text-secondary)]',
      action: () => {
        onToggleContrast();
        onClose();
      },
    },
    ...(onOpenAuthModal ? [{
      id: 'action-auth-modal',
      category: 'Preferences & System' as const,
      title: currentUser ? `Account Profile: ${currentUser.name}` : 'Sign In / Register Account',
      subtitle: currentUser ? `${currentUser.email}` : 'Sync your workspace across devices',
      icon: Sparkles,
      iconColor: 'text-[var(--accent-amber)]',
      action: () => {
        onOpenAuthModal();
        onClose();
      },
    }] : []),
    ...(onOpenAndroidInstallModal ? [{
      id: 'action-android-install',
      category: 'Preferences & System' as const,
      title: 'Download & Install Zenith for Android',
      subtitle: 'Install full native PWA app on Android phone or tablet (offline support, full screen, APK)',
      icon: Smartphone,
      iconColor: 'text-[var(--accent-primary)]',
      badge: 'Android App',
      action: () => {
        onOpenAndroidInstallModal();
        onClose();
      },
    }] : []),
  ];

  // Filter commands by search query
  const filteredCommands = commands.filter((cmd) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase().trim();
    return (
      cmd.title.toLowerCase().includes(q) ||
      cmd.category.toLowerCase().includes(q) ||
      (cmd.subtitle && cmd.subtitle.toLowerCase().includes(q))
    );
  });

  // Handle keyboard events (ArrowUp, ArrowDown, Enter, Escape)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, onClose]);

  // Scroll selected item into view
  useEffect(() => {
    const listElement = listRef.current;
    if (listElement) {
      const selectedItem = listElement.querySelector(`[data-index="${selectedIndex}"]`) as HTMLElement;
      if (selectedItem) {
        selectedItem.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="modal-overlay fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/65">
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: -8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: -8 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="modal-content w-full max-w-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        >
          {/* Search Header */}
          <div className="p-4 border-b border-[var(--border-hairline)] flex items-center gap-3">
            <Search className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelectedIndex(0);
              }}
              placeholder="Type a command, habit toggle, or page..."
              className="w-full bg-transparent text-sm sm:text-base font-medium text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-hidden"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="p-1 rounded-lg hover:bg-[var(--bg-inset)] text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)] bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-md">
              ESC
            </kbd>
          </div>

          {/* Command List grouped */}
          <div
            ref={listRef}
            className="flex-1 overflow-y-auto p-3 space-y-1 select-none scrollbar-thin"
          >
            {filteredCommands.length === 0 ? (
              <div className="p-8 text-center text-[var(--text-muted)] text-xs">
                No matching commands found for "{query}".
              </div>
            ) : (
              filteredCommands.map((cmd, idx) => {
                const Icon = cmd.icon;
                const isSelected = selectedIndex === idx;

                return (
                  <motion.div
                    key={cmd.id}
                    data-index={idx}
                    onClick={cmd.action}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors duration-150 ${
                      isSelected
                        ? 'bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 text-[var(--text-primary)]'
                        : 'hover:bg-[var(--bg-inset)] text-[var(--text-secondary)] border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`p-2 rounded-lg border ${
                          isSelected
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] border-transparent'
                            : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold truncate text-[var(--text-primary)]">
                            {cmd.title}
                          </p>
                          {cmd.badge && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/25 uppercase tracking-wider">
                              {cmd.badge}
                            </span>
                          )}
                        </div>
                        {cmd.subtitle && (
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            {cmd.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <span className="text-[10px] uppercase font-semibold text-[var(--text-muted)] tracking-wider">
                        {cmd.category}
                      </span>
                      <ArrowRight className={`w-3.5 h-3.5 transition-transform ${isSelected ? 'translate-x-0.5 text-[var(--accent-primary)]' : 'text-[var(--text-muted)] opacity-50'}`} />
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>

          {/* Footer Bar with Navigation Hints */}
          <div className="p-3 bg-[var(--bg-inset)] border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md font-mono text-[10px]">
                  ↑↓
                </kbd>{' '}
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-md font-mono text-[10px]">
                  ↵
                </kbd>{' '}
                Select
              </span>
            </div>

            <span className="text-[11px] font-medium text-[var(--accent-primary)]">
              Zenith Command Palette
            </span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
