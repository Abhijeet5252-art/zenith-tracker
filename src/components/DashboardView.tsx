import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  HabitItem,
  RoutineTask,
  UserProfile,
  ActiveTab,
  AppState,
  DayHabitState,
  NightlyRetrospective,
  DeskpadTask,
} from '../types';
import {
  Flame,
  ArrowRight,
  Zap,
  Plus,
  Check,
  FileText,
  Lock,
  Moon,
  Play,
} from 'lucide-react';
import {
  calculateDurationHours,
  formatTime12h,
  isTimeInBlock,
  getTimeProgressPercent,
  getMinutesUntil,
  formatYMDToDisplay,
} from '../lib/utils';
import { AnimatedCounter } from './motion/AnimatedCounter';
import { SpringCheckbox } from './motion/SpringCheckbox';
import { WeeklyReviewModal } from './WeeklyReviewModal';
import { NightlyRetrospectiveModal } from './NightlyRetrospectiveModal';
import { playHapticClick, playPaperTearSound } from '../services/soundService';

interface DashboardViewProps {
  currentDate: string;
  selectedMonth: string;
  tasks: RoutineTask[];
  habits: HabitItem[];
  habitData: { [habitId: string]: DayHabitState };
  habitRecords?: { [monthKey: string]: { [habitId: string]: DayHabitState } };
  allTasks?: { [dateStr: string]: RoutineTask[] };
  focusRating: number;
  onNavigateTab: (tab: ActiveTab) => void;
  onToggleHabitDay: (habitId: string, day: number) => void;
  onUpdateTaskStatus: (taskId: string) => void;
  onUpdateTasks?: (tasks: RoutineTask[]) => void;
  onUpdateTasksForDate?: (dateStr: string, tasks: RoutineTask[]) => void;
  highContrast: boolean;
  currentUser?: UserProfile | null;
  onOpenFocusTimer?: (taskId?: string) => void;
  onOpenShareModal?: () => void;
  onClearHeatmap?: () => void;
  appState?: AppState;
  retrospectives?: { [dateStr: string]: NightlyRetrospective };
  onSaveRetrospective?: (retro: NightlyRetrospective) => void;
  deskpadTasks?: { [dateStr: string]: DeskpadTask[] };
  onSaveDeskpadTasks?: (tasks: DeskpadTask[]) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  currentDate,
  selectedMonth,
  tasks = [],
  habits = [],
  habitData = {},
  habitRecords = {},
  allTasks = {},
  focusRating = 4,
  onNavigateTab,
  onToggleHabitDay,
  onUpdateTaskStatus,
  highContrast,
  currentUser,
  onOpenFocusTimer,
  appState,
  retrospectives = {},
  onSaveRetrospective,
  deskpadTasks = {},
  onSaveDeskpadTasks,
}) => {
  const [isWeeklyReviewOpen, setIsWeeklyReviewOpen] = useState(false);
  const [isRetroModalOpen, setIsRetroModalOpen] = useState(false);

  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const safeHabits = Array.isArray(habits) ? habits : [];
  const safeHabitData = habitData && typeof habitData === 'object' ? habitData : {};

  const fullAppState: AppState = appState || {
    theme: 'dark',
    highContrast,
    currentDate,
    selectedMonth,
    tasks: allTasks,
    habits: safeHabits,
    habitRecords,
    dailyRatings: { [currentDate]: { date: currentDate, rating: focusRating } },
    currentUser,
    autoScheduleEnabled: true,
    gcalConnected: false,
    gcalToken: null,
    focusLogs: [],
    categories: [],
    restDays: [],
  };

  const [nowDate, setNowDate] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNowDate(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentHHMM = `${nowDate.getHours().toString().padStart(2, '0')}:${nowDate.getMinutes().toString().padStart(2, '0')}`;

  const activeTask = safeTasks.find(
    (t) => isTimeInBlock(currentHHMM, t.startTime, t.endTime) || t.status === 'in_progress'
  );
  const upcomingTask = safeTasks.find((t) => {
    const [sH, sM] = t.startTime.split(':').map(Number);
    const startMins = sH * 60 + sM;
    const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
    return startMins > nowMins && t.status !== 'completed';
  });

  const currentDayNumber = new Date(currentDate + 'T12:00:00').getDate() || 1;
  const completedTasksCount = safeTasks.filter((t) => t.status === 'completed').length;
  const totalTasks = safeTasks.length;
  const taskProgressPct = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  const todayCompletedHabitsCount = safeHabits.filter((h) => !!safeHabitData[h.id]?.[currentDayNumber]).length;
  const totalHabits = safeHabits.length;
  const habitProgressPct = totalHabits > 0 ? Math.round((todayCompletedHabitsCount / totalHabits) * 100) : 0;

  const totalActions = totalTasks + totalHabits;
  const completedActions = completedTasksCount + todayCompletedHabitsCount;
  const overallProgressPct = totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0;

  const deepWorkHoursToday = safeTasks
    .filter((t) => t.category === 'deep_work' && (t.status === 'completed' || t.status === 'in_progress'))
    .reduce((acc, t) => acc + calculateDurationHours(t.startTime, t.endTime), 0);

  // Recent 7-day real rhythm strip derived from habitRecords and allTasks
  const recentRhythmDays = useMemo(() => {
    const anchor = new Date(currentDate + 'T12:00:00');
    const days: {
      dateStr: string;
      weekdayLabel: string;
      dayNum: number;
      tone: 'sage' | 'amber' | 'neutral';
      ratio: number;
      isToday: boolean;
    }[] = [];

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(anchor);
      d.setDate(anchor.getDate() - offset);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dayNum = d.getDate();
      const dateStr = `${y}-${m}-${String(dayNum).padStart(2, '0')}`;
      const monthKey = `${y}-${m}`;
      const weekdayLabel = d.toLocaleDateString('en-US', { weekday: 'narrow' });

      const monthHabits = habitRecords[monthKey] || {};
      const dayTasks = allTasks[dateStr] || [];

      let fullHabitHits = 0;
      let noZeroHits = 0;
      safeHabits.forEach((h) => {
        const val = monthHabits[h.id]?.[dayNum];
        if (val === true || val === 'full') fullHabitHits += 1;
        else if (val === 'no_zero') noZeroHits += 1;
      });

      const completedDayTasks = dayTasks.filter((t) => t.status === 'completed').length;
      const denom = safeHabits.length + dayTasks.length;
      const score = fullHabitHits + noZeroHits * 0.5 + completedDayTasks;
      const ratio = denom > 0 ? Math.min(1, score / denom) : 0;

      let tone: 'sage' | 'amber' | 'neutral' = 'neutral';
      if (ratio >= 0.7) {
        tone = 'sage';
      } else if (ratio > 0 || noZeroHits > 0) {
        tone = 'amber';
      }

      days.push({
        dateStr,
        weekdayLabel,
        dayNum,
        tone,
        ratio,
        isToday: offset === 0,
      });
    }
    return days;
  }, [currentDate, habitRecords, allTasks, safeHabits]);

  const activeRhythmCount = recentRhythmDays.filter((d) => d.tone !== 'neutral').length;

  const currentDeskpadList = useMemo(() => {
    const list = deskpadTasks[currentDate] || [];
    return list.slice(0, 3);
  }, [deskpadTasks, currentDate]);

  const [activeDeskpad, setActiveDeskpad] = useState<DeskpadTask[]>(currentDeskpadList);
  const [newDeskpadText, setNewDeskpadText] = useState('');
  const [isTearingSheet, setIsTearingSheet] = useState(false);
  const deskpadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActiveDeskpad(currentDeskpadList);
  }, [currentDeskpadList]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        deskpadInputRef.current?.focus();
        playHapticClick('crisp');
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        playHapticClick('thock');
        setIsRetroModalOpen(true);
      } else if (e.key === '1') {
        onNavigateTab('dashboard');
      } else if (e.key === '2') {
        onNavigateTab('routine');
      } else if (e.key === '3') {
        onNavigateTab('habits');
      } else if (e.key === '4') {
        onNavigateTab('focus');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNavigateTab]);

  const handleTaskToggle = (taskId: string) => {
    playHapticClick('thock');
    onUpdateTaskStatus(taskId);
  };

  const handleHabitToggle = (habitId: string, day: number) => {
    playHapticClick('crisp');
    onToggleHabitDay(habitId, day);
  };

  const handleToggleDeskpad = (id: string) => {
    playHapticClick('crisp');
    const updated = activeDeskpad.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
    setActiveDeskpad(updated);
    if (onSaveDeskpadTasks) onSaveDeskpadTasks(updated);
  };

  const handleAddDeskpadTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeskpadText.trim() || activeDeskpad.length >= 3) return;
    playHapticClick('thock');
    const newTask: DeskpadTask = {
      id: `desk_${Date.now()}`,
      text: newDeskpadText.trim(),
      completed: false,
    };
    const updated = [...activeDeskpad, newTask].slice(0, 3);
    setActiveDeskpad(updated);
    if (onSaveDeskpadTasks) onSaveDeskpadTasks(updated);
    setNewDeskpadText('');
  };

  const handleRemoveDeskpadTask = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    playHapticClick('subtle');
    const updated = activeDeskpad.filter((t) => t.id !== id);
    setActiveDeskpad(updated);
    if (onSaveDeskpadTasks) onSaveDeskpadTasks(updated);
  };

  const handleTearOffDeskpad = () => {
    playPaperTearSound();
    setIsTearingSheet(true);

    setTimeout(() => {
      setActiveDeskpad([]);
      if (onSaveDeskpadTasks) onSaveDeskpadTasks([]);
      setIsTearingSheet(false);
    }, 240);
  };

  const surfaceCard = highContrast
    ? 'bg-white dark:bg-black border border-neutral-900 dark:border-neutral-200'
    : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)]';

  const validDeskpadTasks = activeDeskpad.filter((t) => t.text.trim());
  const deskpadCompletedCount = validDeskpadTasks.filter((t) => t.completed).length;
  const allDeskpadDone = validDeskpadTasks.length === 3 && deskpadCompletedCount === 3;
  const todayRetro = retrospectives[currentDate];
  const displayDate = formatYMDToDisplay(currentDate, { weekday: 'long', month: 'short', day: 'numeric' });
  const firstName = currentUser?.name ? currentUser.name.split(' ')[0] : null;

  const focusBlock = activeTask || upcomingTask;
  const focusProgress = activeTask
    ? getTimeProgressPercent(currentHHMM, activeTask.startTime, activeTask.endTime)
    : 0;

  return (
    <div className="py-2">
      {/* Asymmetric 7 / 5 Editorial Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-start">
        {/* LEFT 7-COLUMN FLOW: Masthead, Current Focus Action, Minimal Schedule List, Quiet Top 3 */}
        <div className="lg:col-span-7 space-y-8 xl:space-y-10">
          {/* 1. Editorial Masthead */}
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
            <div className="space-y-2">
              <h1 className="font-display text-3xl sm:text-[2.25rem] font-medium text-[var(--text-primary)] tracking-tight leading-tight">
                {firstName ? `Today's Focus, ${firstName}` : "Today's Focus"}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] font-mono tabular-nums">
                {displayDate} · {completedTasksCount}/{totalTasks} blocks · {todayCompletedHabitsCount}/{totalHabits} habits
              </p>
            </div>

            <div className="flex items-center gap-5 text-xs font-medium text-[var(--text-muted)] shrink-0">
              {onSaveRetrospective && (
                <button
                  type="button"
                  onClick={() => {
                    playHapticClick('crisp');
                    setIsRetroModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors duration-200 whitespace-nowrap"
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>{todayRetro ? 'Edit Retrospective' : 'Nightly Retrospective'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playHapticClick('crisp');
                  setIsWeeklyReviewOpen(true);
                }}
                className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors duration-200 whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Weekly Review</span>
              </button>
            </div>
          </header>

          {/* 2. Dominant Focal Action Card */}
          <section
            aria-label="Current focus block"
            className={`rounded-2xl p-7 sm:p-9 hardware-accelerated transition-colors duration-200 ${surfaceCard}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-3 min-w-0 flex-1">
                <div className="flex items-center gap-2.5 text-xs font-mono tabular-nums">
                  <span
                    className={`font-semibold tracking-wide ${
                      activeTask
                        ? 'text-[var(--accent-primary)]'
                        : upcomingTask
                        ? 'text-[var(--accent-amber)]'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {activeTask ? 'Active Now' : upcomingTask ? 'Up Next' : 'Schedule Clear'}
                  </span>
                  {focusBlock && (
                    <>
                      <span className="text-[var(--text-muted)] opacity-50" aria-hidden="true">·</span>
                      <span className="text-[var(--text-secondary)]">
                        {formatTime12h(focusBlock.startTime)} – {formatTime12h(focusBlock.endTime)}
                      </span>
                    </>
                  )}
                  {!activeTask && upcomingTask && (
                    <>
                      <span className="text-[var(--text-muted)] opacity-50" aria-hidden="true">·</span>
                      <span className="text-[var(--text-muted)]">
                        in {getMinutesUntil(currentHHMM, upcomingTask.startTime)}m
                      </span>
                    </>
                  )}
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-medium text-[var(--text-primary)] tracking-tight leading-snug">
                  {focusBlock
                    ? focusBlock.title
                    : totalTasks > 0
                    ? 'All scheduled blocks completed today'
                    : 'No time blocks scheduled for today'}
                </h2>

                {focusBlock?.notes && (
                  <p className="text-sm text-[var(--text-muted)] max-w-xl leading-relaxed">
                    {focusBlock.notes}
                  </p>
                )}

                {activeTask && (
                  <div className="pt-2 max-w-md space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                      <span>Session elapsed</span>
                      <span>{focusProgress}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300 ease-out"
                        style={{ width: `${focusProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="shrink-0">
                {onOpenFocusTimer && focusBlock ? (
                  <button
                    type="button"
                    onClick={() => {
                      playHapticClick('thock');
                      onOpenFocusTimer(focusBlock.id);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-sm font-semibold inline-flex items-center gap-2 transition-colors duration-200 whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Focus</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      playHapticClick('crisp');
                      onNavigateTab('routine');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-sm font-semibold inline-flex items-center gap-2 transition-colors duration-200 whitespace-nowrap"
                  >
                    <span>Plan Routine</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* 3. Today's Minimal Schedule List (Checkbox + Title + Time Range, py-4) */}
          <section className={`rounded-2xl p-7 sm:p-9 hardware-accelerated ${surfaceCard}`}>
            <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
              <div className="flex items-baseline gap-3">
                <h3 className="font-display text-lg font-medium text-[var(--text-primary)]">
                  Today's Schedule
                </h3>
                <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                  {completedTasksCount}/{totalTasks}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playHapticClick('crisp');
                  onNavigateTab('routine');
                }}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Manage Routine</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              {safeTasks.slice(0, 7).map((task) => {
                const isCompleted = task.status === 'completed';
                const isActiveNow = isTimeInBlock(currentHHMM, task.startTime, task.endTime);

                return (
                  <div
                    key={task.id}
                    onClick={() => handleTaskToggle(task.id)}
                    className="py-4 flex items-center justify-between gap-4 cursor-pointer group transition-opacity duration-200"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <SpringCheckbox
                        checked={isCompleted}
                        onChange={() => handleTaskToggle(task.id)}
                        size="md"
                      />
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-sm sm:text-[15px] truncate transition-colors duration-200 ${
                            isCompleted
                              ? 'line-through text-[var(--text-muted)]'
                              : isActiveNow
                              ? 'font-semibold text-[var(--accent-primary)]'
                              : 'font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]'
                          }`}
                        >
                          {task.title}
                        </span>
                        {task.isAnchorBlock && (
                          <Lock
                            className="w-3 h-3 text-[var(--accent-amber)] shrink-0 opacity-85"
                            aria-label="Recurring Anchor Block"
                          />
                        )}
                      </div>
                    </div>

                    <span
                      className={`text-xs font-mono tabular-nums shrink-0 whitespace-nowrap ${
                        isActiveNow
                          ? 'text-[var(--accent-primary)] font-semibold'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {task.startTime} – {task.endTime}
                    </span>
                  </div>
                );
              })}

              {safeTasks.length === 0 && (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-[var(--text-muted)]">
                    No routine blocks scheduled for today.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playHapticClick('crisp');
                      onNavigateTab('routine');
                    }}
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    Add your first block →
                  </button>
                </div>
              )}

              {safeTasks.length > 7 && (
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      playHapticClick('crisp');
                      onNavigateTab('routine');
                    }}
                    className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors duration-200"
                  >
                    View all {safeTasks.length} blocks in Routine →
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* 4. Today's Top 3 (Quiet Priority Sheet) */}
          <section
            className={`rounded-2xl p-7 sm:p-9 hardware-accelerated transition-opacity duration-200 ${surfaceCard} ${
              isTearingSheet ? 'opacity-40' : 'opacity-100'
            }`}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
              <div>
                <div className="flex items-baseline gap-3">
                  <h3 className="font-display text-lg font-medium text-[var(--text-primary)]">
                    Today's Top 3
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                    {deskpadCompletedCount}/3
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Three non-negotiable outcomes for the day.
                </p>
              </div>

              {validDeskpadTasks.length > 0 && (
                <button
                  type="button"
                  onClick={handleTearOffDeskpad}
                  className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors duration-200 whitespace-nowrap ${
                    allDeskpadDone
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/30 text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  Tear Off Sheet
                </button>
              )}
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              <AnimatePresence initial={false}>
                {activeDeskpad.map((task, idx) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => task.text && handleToggleDeskpad(task.id)}
                    className="py-4 flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <span className="text-xs font-mono tabular-nums text-[var(--text-muted)] w-5 shrink-0">
                        0{idx + 1}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors duration-200 ${
                          task.completed
                            ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                            : 'border-[var(--border-strong)] group-hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span
                        className={`text-sm truncate transition-colors duration-200 ${
                          task.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {task.text}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleRemoveDeskpadTask(task.id, e)}
                      className="opacity-0 group-hover:opacity-100 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] px-1.5 py-0.5 transition-opacity duration-200"
                      title="Remove priority"
                    >
                      ×
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>

              {activeDeskpad.length === 0 && (
                <p className="py-4 text-xs text-[var(--text-muted)]">
                  Add up to three core priorities below (shortcut: D).
                </p>
              )}
            </div>

            {activeDeskpad.length < 3 && (
              <form onSubmit={handleAddDeskpadTask} className="mt-4 pt-4 border-t border-[var(--border-hairline)] flex gap-2.5">
                <input
                  ref={deskpadInputRef}
                  type="text"
                  placeholder={`Priority ${activeDeskpad.length + 1} of 3...`}
                  value={newDeskpadText}
                  onChange={(e) => setNewDeskpadText(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-primary)] transition-colors duration-200"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[var(--bg-inset)] hover:border-[var(--border-strong)] border border-[var(--border-hairline)] text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-200 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </form>
            )}
          </section>
        </div>

        {/* RIGHT 5-COLUMN RAIL: Completion Progress, Streak Readout, Recent Rhythm Strip, Compact Habit Pills */}
        <aside className="lg:col-span-5 space-y-8">
          {/* 1. Completion Progress & Streak Readout */}
          <section className={`rounded-2xl p-7 sm:p-8 hardware-accelerated space-y-7 ${surfaceCard}`}>
            {/* Completion Progress */}
            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-display text-lg font-medium text-[var(--text-primary)]">
                  Daily Progress
                </h3>
                <span className="font-mono text-2xl font-semibold tabular-nums text-[var(--accent-primary)]">
                  <AnimatedCounter value={overallProgressPct} suffix="%" />
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300 ease-out"
                  style={{ width: `${overallProgressPct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-6 pt-1 text-xs">
                <div className="space-y-1">
                  <span className="text-[var(--text-muted)] block">Routine</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                    {taskProgressPct}% <span className="text-[var(--text-muted)] font-normal">({completedTasksCount}/{totalTasks})</span>
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[var(--text-muted)] block">Habits</span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                    {habitProgressPct}% <span className="text-[var(--text-muted)] font-normal">({todayCompletedHabitsCount}/{totalHabits})</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Streak & Focus Readout */}
            <div className="pt-6 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <span className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                  <span>Active Streak</span>
                </span>
                <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--accent-amber)]">
                  <AnimatedCounter value={currentUser?.currentStreak || 1} suffix="d" />
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-[var(--text-muted)] block">
                  Deep Work · Focus
                </span>
                <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                  <AnimatedCounter value={Math.round(deepWorkHoursToday * 10) / 10} decimals={1} suffix="h" />
                  <span className="text-sm font-normal text-[var(--text-muted)] ml-2">
                    {focusRating}/5
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Recent Rhythm Strip (Trailing 7 Days) */}
          <section className={`rounded-2xl p-7 sm:p-8 hardware-accelerated space-y-5 ${surfaceCard}`}>
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-medium text-[var(--text-primary)]">
                  Recent Rhythm
                </h3>
                <p className="text-xs text-[var(--text-muted)] font-mono tabular-nums mt-0.5">
                  {activeRhythmCount}/7 active days
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playHapticClick('crisp');
                  onNavigateTab('analytics');
                }}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Analytics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2.5 pt-1">
              {recentRhythmDays.map((day) => (
                <div key={day.dateStr} className="flex flex-col items-center gap-2">
                  <div
                    title={`${day.dateStr}: ${Math.round(day.ratio * 100)}% completion`}
                    className={`w-full h-11 rounded-xl border transition-colors duration-200 flex items-end justify-center p-1.5 ${
                      day.tone === 'sage'
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                        : day.tone === 'amber'
                        ? 'bg-[var(--accent-amber-soft)] border-[var(--accent-amber)]/40 text-[var(--accent-amber)]'
                        : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                    } ${day.isToday ? 'ring-1 ring-[var(--border-strong)] ring-offset-2 ring-offset-[var(--bg-surface)]' : ''}`}
                  >
                    <span className="font-mono text-[10px] font-semibold tabular-nums leading-none">
                      {day.dayNum}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      day.isToday ? 'font-semibold text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {day.weekdayLabel}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Compact Habit Pills */}
          <section className={`rounded-2xl p-7 sm:p-8 hardware-accelerated space-y-5 ${surfaceCard}`}>
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-medium text-[var(--text-primary)]">
                  Today's Habits
                </h3>
                <p className="text-xs text-[var(--text-muted)] font-mono tabular-nums mt-0.5">
                  Day {currentDayNumber} · Tap to cycle Full or No-Zero
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playHapticClick('crisp');
                  onNavigateTab('habits');
                }}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Matrix</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {safeHabits.length > 0 ? (
              <div className="flex flex-wrap gap-2.5 pt-1">
                {safeHabits.map((habit) => {
                  const cellVal = safeHabitData[habit.id]?.[currentDayNumber];
                  const isFull = cellVal === true || cellVal === 'full';
                  const isNoZero = cellVal === 'no_zero';

                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => handleHabitToggle(habit.id, currentDayNumber)}
                      title={habit.triggerAnchor ? `Trigger: ${habit.triggerAnchor}` : habit.name}
                      className={`min-h-[40px] px-4 py-2 rounded-full border text-xs font-medium inline-flex items-center gap-2 transition-colors duration-200 max-w-full ${
                        isFull
                          ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/45 text-[var(--accent-primary)] font-semibold'
                          : isNoZero
                          ? 'bg-[var(--accent-amber-soft)] border-[var(--accent-amber)]/45 text-[var(--accent-amber)] font-semibold'
                          : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {isFull ? (
                        <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.75]" />
                      ) : isNoZero ? (
                        <Zap className="w-3.5 h-3.5 shrink-0 fill-current" />
                      ) : (
                        <span className="w-2.5 h-2.5 rounded-full border border-[var(--border-strong)] shrink-0" />
                      )}
                      <span className="truncate">{habit.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center rounded-xl border border-dashed border-[var(--border-hairline)] space-y-2.5">
                <p className="text-xs text-[var(--text-muted)]">
                  No habits configured yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playHapticClick('crisp');
                    onNavigateTab('habits');
                  }}
                  className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  Create your first habit →
                </button>
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Weekly Review Modal */}
      <WeeklyReviewModal
        isOpen={isWeeklyReviewOpen}
        onClose={() => setIsWeeklyReviewOpen(false)}
        state={fullAppState}
      />

      {/* Nightly 3-Question Retrospective Modal */}
      {onSaveRetrospective && (
        <NightlyRetrospectiveModal
          isOpen={isRetroModalOpen}
          onClose={() => setIsRetroModalOpen(false)}
          currentDate={currentDate}
          onSaveRetrospective={onSaveRetrospective}
          existingRetro={todayRetro}
          allRetros={retrospectives}
        />
      )}
    </div>
  );
};
