import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { HabitItem, RoutineTask, UserProfile, ActiveTab, AppState } from '../types';
import { 
  CheckCircle2, 
  Clock, 
  Flame, 
  TrendingUp, 
  Target, 
  ArrowRight, 
  Sparkles, 
  Calendar, 
  Zap, 
  Activity, 
  Plus,
  Brain,
  Play,
  Radio,
  Check,
  ShieldCheck,
  Sprout,
  Trophy,
  BarChart,
  FileText
} from 'lucide-react';
import { calculateDurationHours, formatTime12h, isTimeInBlock, getTimeProgressPercent, getMinutesUntil } from '../lib/utils';
import { CATEGORY_COLORS } from '../data';
import { TiltCard } from './motion/TiltCard';
import { AnimatedCounter } from './motion/AnimatedCounter';
import { SpringCheckbox } from './motion/SpringCheckbox';
import { AnnualHeatmap } from './AnnualHeatmap';
import { VirtualGarden } from './VirtualGarden';
import { AchievementBadges } from './AchievementBadges';
import { WeeklyReviewModal } from './WeeklyReviewModal';
import { playHapticClick } from '../services/soundService';

interface DashboardViewProps {
  currentDate: string;
  selectedMonth: string;
  tasks: RoutineTask[];
  habits: HabitItem[];
  habitData: { [habitId: string]: { [day: number]: boolean } };
  habitRecords?: { [monthKey: string]: { [habitId: string]: { [day: number]: boolean } } };
  allTasks?: { [dateStr: string]: RoutineTask[] };
  focusRating: number;
  onNavigateTab: (tab: ActiveTab) => void;
  onToggleHabitDay: (habitId: string, day: number) => void;
  onUpdateTaskStatus: (taskId: string) => void;
  highContrast: boolean;
  currentUser?: UserProfile | null;
  onOpenFocusTimer?: (taskId?: string) => void;
  onOpenShareModal?: () => void;
  onClearHeatmap?: () => void;
  appState?: AppState;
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
  onOpenShareModal,
  onClearHeatmap,
  appState,
}) => {
  const [isWeeklyReviewOpen, setIsWeeklyReviewOpen] = useState(false);
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const safeHabits = Array.isArray(habits) ? habits : [];
  const safeHabitData = habitData && typeof habitData === 'object' ? habitData : {};

  const fullAppState: AppState = appState || {
    theme: 'dark',
    highContrast: highContrast,
    currentDate: currentDate,
    selectedMonth: selectedMonth,
    tasks: allTasks,
    habits: safeHabits,
    habitRecords: habitRecords,
    dailyRatings: { [currentDate]: { date: currentDate, rating: focusRating } },
    currentUser: currentUser,
    autoScheduleEnabled: true,
    gcalConnected: false,
    gcalToken: null,
    focusLogs: [],
    categories: [],
    restDays: [],
  };

  // Live time ticker
  const [nowDate, setNowDate] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNowDate(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentHHMM = `${nowDate.getHours().toString().padStart(2, '0')}:${nowDate.getMinutes().toString().padStart(2, '0')}`;
  const currentTimeString12h = nowDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const activeTask = safeTasks.find((t) => isTimeInBlock(currentHHMM, t.startTime, t.endTime) || t.status === 'in_progress');
  const upcomingTask = safeTasks.find((t) => {
    const [sH, sM] = t.startTime.split(':').map(Number);
    const startMins = sH * 60 + sM;
    const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
    return startMins > nowMins && t.status !== 'completed';
  });

  const currentDayNumber = new Date(currentDate).getDate() || 1;
  const completedTasksCount = safeTasks.filter((t) => t.status === 'completed').length;
  const totalTasks = safeTasks.length;
  const taskProgressPct = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  // Calculate today's completed habits
  const todayCompletedHabitsCount = safeHabits.filter((h) => !!safeHabitData[h.id]?.[currentDayNumber]).length;
  const totalHabits = safeHabits.length;
  const habitProgressPct = totalHabits > 0 ? Math.round((todayCompletedHabitsCount / totalHabits) * 100) : 0;

  // Calculate deep work total hours today
  const deepWorkHoursToday = safeTasks
    .filter((t) => t.category === 'deep_work' && (t.status === 'completed' || t.status === 'in_progress'))
    .reduce((acc, t) => acc + calculateDurationHours(t.startTime, t.endTime), 0);

  const disciplineScore = Math.round((taskProgressPct + habitProgressPct) / 2);

  const handleTaskToggle = (taskId: string) => {
    playHapticClick('thock');
    onUpdateTaskStatus(taskId);
  };

  const handleHabitToggle = (habitId: string, day: number) => {
    playHapticClick('crisp');
    onToggleHabitDay(habitId, day);
  };

  return (
    <div className="space-y-6">
      {/* Live Active Protocol Banner with Tilt & Glow */}
      <TiltCard
        tiltIntensity={6}
        glowBorder={true}
        glowColor="cyan"
        highContrast={highContrast}
        className="w-full"
      >
        <div className="p-6 sm:p-7 bg-gradient-to-r from-slate-900/95 via-[#0b1329]/95 to-slate-900/95 text-white relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* Subtle animated background grid overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />

          <div className="space-y-2 z-10">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 backdrop-blur-sm">
                <Radio className="w-3 h-3 animate-pulse text-cyan-400" /> Live Scheduling Engine
              </span>
              <span className="text-xs font-mono text-slate-300 font-semibold bg-white/5 px-2.5 py-0.5 rounded-lg border border-white/10">
                {currentTimeString12h}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {currentUser ? `Welcome back, ${currentUser.name}` : 'Zenith High-Discipline Protocol'}
            </h2>

            <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
              {activeTask ? (
                <span>
                  Currently Scheduled:{' '}
                  <strong className="text-emerald-400 font-bold">{activeTask.title}</strong> ({formatTime12h(activeTask.startTime)} - {formatTime12h(activeTask.endTime)})
                </span>
              ) : upcomingTask ? (
                <span>
                  Next Protocol Block:{' '}
                  <strong className="text-cyan-300 font-bold">{upcomingTask.title}</strong> starts in{' '}
                  {getMinutesUntil(currentHHMM, upcomingTask.startTime)} minutes.
                </span>
              ) : (
                'All scheduled routine blocks for today are finished. Review performance analytics or log tomorrow.'
              )}
            </p>

            {activeTask && (
              <div className="w-full max-w-md space-y-1 pt-1">
                <div className="w-full h-2 bg-slate-800/80 rounded-full overflow-hidden border border-white/5">
                  <motion.div
                    className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                    initial={{ width: 0 }}
                    animate={{ width: `${getTimeProgressPercent(currentHHMM, activeTask.startTime, activeTask.endTime)}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 z-10 shrink-0 w-full sm:w-auto flex-wrap">
            {onOpenFocusTimer && (
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => { playHapticClick('thock'); onOpenFocusTimer(activeTask?.id); }}
                className="w-full sm:w-auto px-4 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition-all"
              >
                <Brain className="w-4 h-4" />
                <span>Launch Focus</span>
              </motion.button>
            )}

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => { playHapticClick('crisp'); setIsWeeklyReviewOpen(true); }}
              className="px-3.5 py-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              title="Generate weekly summary and performance card"
            >
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>Weekly Review</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => { playHapticClick('crisp'); onNavigateTab('routine'); }}
              className="px-3.5 py-3 rounded-2xl bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 text-xs font-bold text-slate-200 transition-colors"
            >
              Today's Schedule
            </motion.button>
          </div>
        </div>
      </TiltCard>

      {/* Hero Overview Matrix Cards with 3D Tilt & Rolling Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Daily Routine Progress */}
        <TiltCard
          glowBorder={true}
          glowColor="cyan"
          tiltIntensity={10}
          highContrast={highContrast}
          className="cursor-pointer"
          onClick={() => { playHapticClick('crisp'); onNavigateTab('routine'); }}
        >
          <div className="p-5 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Routine Execution
                </span>
                <div className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/80 text-cyan-600 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-800/60 shadow-xs">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
                  <AnimatedCounter value={taskProgressPct} suffix="%" />
                </span>
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                  {completedTasksCount}/{totalTasks} blocks
                </span>
              </div>
            </div>

            <div className="w-full bg-slate-100 dark:bg-slate-800/80 h-2 rounded-full mt-3 overflow-hidden">
              <motion.div
                className="bg-gradient-to-r from-cyan-500 to-indigo-600 h-full rounded-full shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                initial={{ width: 0 }}
                animate={{ width: `${taskProgressPct}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>
        </TiltCard>

        {/* Daily Habits Check */}
        <TiltCard
          glowBorder={true}
          glowColor="emerald"
          tiltIntensity={10}
          highContrast={highContrast}
          className="cursor-pointer"
          onClick={() => { playHapticClick('crisp'); onNavigateTab('habits'); }}
        >
          <div className="p-5 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Today's Habits
                </span>
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60 shadow-xs">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
                  <AnimatedCounter value={habitProgressPct} suffix="%" />
                </span>
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                  {todayCompletedHabitsCount}/{totalHabits} done
                </span>
              </div>
            </div>

            <div className="w-full bg-slate-100 dark:bg-slate-800/80 h-2 rounded-full mt-3 overflow-hidden">
              <motion.div
                className="bg-gradient-to-r from-emerald-400 to-teal-500 h-full rounded-full shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                initial={{ width: 0 }}
                animate={{ width: `${habitProgressPct}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>
        </TiltCard>

        {/* Focused Deep Work Hours */}
        <TiltCard
          glowBorder={true}
          glowColor="indigo"
          tiltIntensity={10}
          highContrast={highContrast}
          className="cursor-pointer"
          onClick={() => { playHapticClick('crisp'); onNavigateTab('routine'); }}
        >
          <div className="p-5 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Deep Work Today
                </span>
                <div className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/80 text-cyan-600 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-800/60 shadow-xs">
                  <Zap className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
                  <AnimatedCounter value={Math.round(deepWorkHoursToday * 10) / 10} decimals={1} suffix="h" />
                </span>
                <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                  Target: 4.0h
                </span>
              </div>
            </div>

            <div className="w-full bg-slate-100 dark:bg-slate-800/80 h-2 rounded-full mt-3 overflow-hidden">
              <motion.div
                className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full rounded-full shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, (deepWorkHoursToday / 4) * 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>
        </TiltCard>

        {/* Daily Discipline Score */}
        <TiltCard
          glowBorder={true}
          glowColor="amber"
          tiltIntensity={10}
          highContrast={highContrast}
          className="cursor-pointer"
          onClick={() => { playHapticClick('crisp'); onNavigateTab('analytics'); }}
        >
          <div className="p-5 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Discipline Level
                </span>
                <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/80 text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-800/60 shadow-xs">
                  <Flame className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
                  <AnimatedCounter value={disciplineScore} suffix="%" />
                </span>
                <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                  Rating: {focusRating}/5 ★
                </span>
              </div>
            </div>

            <div className="w-full bg-slate-100 dark:bg-slate-800/80 h-2 rounded-full mt-3 overflow-hidden">
              <motion.div
                className="bg-gradient-to-r from-orange-400 to-amber-500 h-full rounded-full shadow-[0_0_10px_rgba(249,115,22,0.4)]"
                initial={{ width: 0 }}
                animate={{ width: `${disciplineScore}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>
        </TiltCard>
      </div>

      {/* Virtual Discipline Growth Garden Widget */}
      <VirtualGarden
        currentStreak={currentUser?.currentStreak || 1}
        dailyHabitCompletionPct={habitProgressPct}
        totalHabitsCompleted={todayCompletedHabitsCount}
        highContrast={highContrast}
        onWaterPlant={() => playHapticClick('crisp')}
      />

      {/* Main Dual Grid: Today's Active Schedule & Quick Habit Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Today's Time Blocks */}
        <TiltCard tiltIntensity={6} highContrast={highContrast} interactive={false}>
          <div className="p-6 flex flex-col justify-between h-full space-y-4">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Today's Time Blocks
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Click checkbox to toggle block completion (+50 XP)
                  </p>
                </div>
                <motion.button
                  whileHover={{ x: 2 }}
                  onClick={() => { playHapticClick('crisp'); onNavigateTab('routine'); }}
                  className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
                >
                  View Routine <ArrowRight className="w-3.5 h-3.5" />
                </motion.button>
              </div>

              <div className="space-y-2.5">
                {safeTasks.slice(0, 5).map((task) => {
                  const isCompleted = task.status === 'completed';
                  const catStyle = CATEGORY_COLORS[task.category] || CATEGORY_COLORS.deep_work;
                  const isActiveNow = isTimeInBlock(currentHHMM, task.startTime, task.endTime);

                  return (
                    <motion.div
                      key={task.id}
                      whileHover={{ scale: 1.015 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleTaskToggle(task.id)}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        isActiveNow
                          ? 'bg-emerald-500/10 dark:bg-emerald-950/30 border-emerald-400/60 ring-2 ring-emerald-400/30 shadow-md'
                          : isCompleted
                          ? 'bg-slate-50/60 dark:bg-slate-800/30 border-slate-200/60 dark:border-slate-800 text-slate-400'
                          : 'bg-white dark:bg-slate-800/70 border-slate-200/90 dark:border-slate-700/80 hover:border-cyan-400/60 dark:hover:border-cyan-500/50 shadow-xs'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SpringCheckbox
                          checked={isCompleted}
                          onChange={() => handleTaskToggle(task.id)}
                          color="#10b981"
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p
                              className={`text-sm font-semibold truncate ${
                                isCompleted ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {task.title}
                            </p>
                            {isActiveNow && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-400 text-slate-950 animate-pulse">
                                Active
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-slate-600 dark:text-slate-300">
                            {task.startTime} – {task.endTime}
                          </span>
                        </div>
                      </div>

                      <span className={`px-2.5 py-1 text-[10px] font-semibold rounded-lg uppercase tracking-wider ${catStyle.badge}`}>
                        {task.category.replace('_', ' ')}
                      </span>
                    </motion.div>
                  );
                })}

                {safeTasks.length === 0 && (
                  <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-slate-400 text-xs">
                    No routine blocks scheduled for today.
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs text-slate-600 dark:text-slate-300">
              <span>{safeTasks.length} total blocks planned</span>
              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={() => { playHapticClick('crisp'); onNavigateTab('routine'); }}
                className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:text-cyan-700"
              >
                + Manage Schedule
              </motion.button>
            </div>
          </div>
        </TiltCard>

        {/* Right: Quick Habit Check Today */}
        <TiltCard tiltIntensity={6} highContrast={highContrast} interactive={false}>
          <div className="p-6 flex flex-col justify-between h-full space-y-4">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Today's Habit Checklist (Day {currentDayNumber})
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Click to mark discipline checks for today (+15 XP)
                  </p>
                </div>
                <motion.button
                  whileHover={{ x: 2 }}
                  onClick={() => { playHapticClick('crisp'); onNavigateTab('habits'); }}
                  className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
                >
                  31-Day Matrix <ArrowRight className="w-3.5 h-3.5" />
                </motion.button>
              </div>

              <div className="space-y-2.5">
                {safeHabits.map((habit) => {
                  const isChecked = !!safeHabitData[habit.id]?.[currentDayNumber];

                  return (
                    <motion.div
                      key={habit.id}
                      whileHover={{ scale: 1.015 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleHabitToggle(habit.id, currentDayNumber)}
                      className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer select-none ${
                        isChecked
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/60 dark:border-emerald-900/40 shadow-xs'
                          : 'bg-white dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 hover:border-cyan-400/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-3.5 h-3.5 rounded-full shadow-xs ring-2 ring-white/20"
                          style={{ backgroundColor: habit.color }}
                        />
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              isChecked ? 'text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {habit.name}
                          </p>
                          <span className="text-[10px] text-slate-600 dark:text-slate-300">
                            Target: {habit.targetDays} days/mo
                          </span>
                        </div>
                      </div>

                      <SpringCheckbox
                        checked={isChecked}
                        onChange={() => handleHabitToggle(habit.id, currentDayNumber)}
                        color={habit.color}
                        size="md"
                      />
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" /> Compounding habits build discipline
              </span>
              <motion.button
                whileHover={{ scale: 1.05 }}
                onClick={() => { playHapticClick('crisp'); onNavigateTab('habits'); }}
                className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:text-cyan-700"
              >
                Open 31-Day Grid
              </motion.button>
            </div>
          </div>
        </TiltCard>
      </div>

      {/* 365-Day Consistency Heatmap Section on Dashboard */}
      <AnnualHeatmap
        year={parseInt(selectedMonth.split('-')[0], 10) || 2026}
        habits={safeHabits}
        habitRecords={habitRecords}
        allTasks={allTasks}
        highContrast={highContrast}
        onSelectDate={() => onNavigateTab('routine')}
        onClearHeatmap={onClearHeatmap}
      />

      {/* Gamification Milestone & Achievement Badges */}
      <AchievementBadges appState={fullAppState} />

      {/* Weekly Review Performance Card Modal */}
      <WeeklyReviewModal
        isOpen={isWeeklyReviewOpen}
        onClose={() => setIsWeeklyReviewOpen(false)}
        state={fullAppState}
      />
    </div>
  );
};
