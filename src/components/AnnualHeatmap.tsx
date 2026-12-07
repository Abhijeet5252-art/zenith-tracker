import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HabitItem, RoutineTask, DailyFocusRating, DayHabitState } from '../types';
import { 
  calculateDurationHours, 
  formatLocalDateToYMD, 
  formatLocalDateToYM, 
  formatYMDToDisplay, 
  getTodayYMD 
} from '../lib/utils';
import { TiltCard } from './motion/TiltCard';
import { 
  Calendar, 
  Flame, 
  Sparkles, 
  Zap, 
  Info,
  ChevronRight,
  TrendingUp,
  CheckCircle2,
  Trash2,
  Grid,
  CalendarDays,
  Columns3,
  ArrowRight,
  Target
} from 'lucide-react';
import { playHapticClick } from '../services/soundService';

interface AnnualHeatmapProps {
  year?: number;
  habits: HabitItem[];
  habitRecords: { [monthKey: string]: { [habitId: string]: DayHabitState } };
  allTasks?: { [dateStr: string]: RoutineTask[] };
  dailyRatings?: { [dateStr: string]: DailyFocusRating };
  highContrast?: boolean;
  onSelectDate?: (dateStr: string) => void;
  onClearHeatmap?: () => void;
}

export interface DayCellData {
  dateStr: string;
  dayOfYear: number;
  dateObj: Date;
  dayOfMonth: number;
  monthIndex: number;
  dayOfWeek: number; // 0 = Sun, 1 = Mon, ... 6 = Sat
  weekIndex: number;
  completedHabitsCount: number;
  totalHabitsCount: number;
  deepWorkHours: number;
  executionRatePct: number;
  intensityLevel: 0 | 1 | 2 | 3 | 4;
  rating?: number;
  isToday?: boolean;
  isFuture?: boolean;
}

type HeatmapViewMode = 'panorama' | 'monthly' | 'quarterly';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June', 
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const AnnualHeatmap: React.FC<AnnualHeatmapProps> = ({
  year = 2026,
  habits = [],
  habitRecords = {},
  allTasks = {},
  dailyRatings = {},
  highContrast = false,
  onSelectDate,
  onClearHeatmap,
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(year);
  const [viewMode, setViewMode] = useState<HeatmapViewMode>('panorama');
  const [selectedQuarter, setSelectedQuarter] = useState<number>(1); // 1, 2, 3, 4
  const [hoveredDay, setHoveredDay] = useState<{
    day: DayCellData;
    x: number;
    y: number;
  } | null>(null);
  const [clickedDay, setClickedDay] = useState<DayCellData | null>(null);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);

  // Generate 365/366 day dataset for the year
  const heatmapData = useMemo(() => {
    const isLeap = (selectedYear % 4 === 0 && selectedYear % 100 !== 0) || selectedYear % 400 === 0;
    const totalDays = isLeap ? 366 : 365;
    const startDate = new Date(selectedYear, 0, 1, 12, 0, 0);
    const startDayOfWeek = startDate.getDay(); // 0 is Sun

    const cells: DayCellData[] = [];
    const todayStr = getTodayYMD();
    const today = new Date();

    let activeDaysCount = 0;
    let totalAnnualDeepWorkHours = 0;
    let totalAnnualHabitChecks = 0;
    let totalPossibleHabits = 0;

    for (let dayIdx = 0; dayIdx < totalDays; dayIdx++) {
      const curDate = new Date(selectedYear, 0, dayIdx + 1, 12, 0, 0);
      const dateStr = formatLocalDateToYMD(curDate);
      const monthKey = formatLocalDateToYM(curDate);
      const dayOfMonth = curDate.getDate();
      const dayOfWeek = curDate.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
      // Calculate exact column week index (0..52)
      const weekIndex = Math.floor((dayIdx + startDayOfWeek) / 7);

      const isToday = dateStr === todayStr;
      const isFuture = dateStr > todayStr;

      // 1. Check habit records strictly from actual saved data
      const monthData = habitRecords[monthKey] || {};
      let completedHabits = 0;
      habits.forEach((h) => {
        if (monthData[h.id]?.[dayOfMonth]) {
          completedHabits++;
        }
      });

      // 2. Deep work hours from allTasks
      const tasksOnDay = allTasks[dateStr] || [];
      let deepWorkHours = 0;
      if (tasksOnDay.length > 0) {
        deepWorkHours = tasksOnDay
          .filter((t) => t.category === 'deep_work' && (t.status === 'completed' || t.status === 'in_progress'))
          .reduce((acc, t) => acc + calculateDurationHours(t.startTime, t.endTime), 0);
      }

      // 3. Execution rate percentage calculation
      const habitTotal = Math.max(1, habits.length || 5);
      const habitPct = (completedHabits / habitTotal) * 100;
      const deepWorkScore = Math.min(100, (deepWorkHours / 4) * 100);
      const executionRate = isFuture ? 0 : Math.min(100, Math.round((habitPct * 0.6) + (deepWorkScore * 0.4)));

      // 4. Intensity level (0 to 4)
      let intensity: 0 | 1 | 2 | 3 | 4 = 0;
      if (isFuture || executionRate === 0) {
        intensity = 0;
      } else if (executionRate <= 25) {
        intensity = 1;
      } else if (executionRate <= 50) {
        intensity = 2;
      } else if (executionRate <= 75) {
        intensity = 3;
      } else {
        intensity = 4;
      }

      const rating = dailyRatings[dateStr]?.rating || (intensity >= 3 ? 5 : intensity >= 1 ? 4 : 0);

      if (intensity > 0) {
        activeDaysCount++;
        totalAnnualDeepWorkHours += deepWorkHours;
        totalAnnualHabitChecks += completedHabits;
      }
      if (!isFuture) {
        totalPossibleHabits += habitTotal;
      }

      cells.push({
        dateStr,
        dayOfYear: dayIdx + 1,
        dateObj: curDate,
        dayOfMonth,
        monthIndex: curDate.getMonth(),
        dayOfWeek,
        weekIndex,
        completedHabitsCount: completedHabits,
        totalHabitsCount: habitTotal,
        deepWorkHours: Math.round(deepWorkHours * 10) / 10,
        executionRatePct: executionRate,
        intensityLevel: intensity,
        rating,
        isToday,
        isFuture,
      });
    }

    return {
      cells,
      totalDays,
      activeDaysCount,
      totalAnnualDeepWorkHours: Math.round(totalAnnualDeepWorkHours * 10) / 10,
      totalAnnualHabitChecks,
      averageExecutionRate: activeDaysCount > 0 ? Math.round((activeDaysCount / totalDays) * 100) : 0,
      startDayOfWeek,
    };
  }, [selectedYear, habits, habitRecords, allTasks, dailyRatings]);

  // Intensity color map (Warm Sage scale)
  const getCellColor = (level: 0 | 1 | 2 | 3 | 4, isToday = false) => {
    let base = '';
    switch (level) {
      case 0:
        base = 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)]';
        break;
      case 1:
        base = 'bg-[#2f6f52]/20 dark:bg-[#78b896]/20 border-[#2f6f52]/30 dark:border-[#78b896]/30 text-[var(--text-primary)]';
        break;
      case 2:
        base = 'bg-[#2f6f52]/45 dark:bg-[#78b896]/45 border-[#2f6f52]/55 dark:border-[#78b896]/55 text-[var(--text-primary)]';
        break;
      case 3:
        base = 'bg-[#2f6f52]/75 dark:bg-[#78b896]/75 border-[#2f6f52]/80 dark:border-[#78b896]/80 text-[var(--accent-primary-fg)]';
        break;
      case 4:
        base = 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--accent-primary-fg)]';
        break;
      default:
        base = 'bg-[var(--bg-inset)] border-[var(--border-hairline)]';
    }
    if (isToday) {
      base += ' ring-2 ring-[var(--accent-amber)] ring-offset-1 ring-offset-[var(--bg-surface)]';
    }
    return base;
  };

  // Build exact 53 columns x 7 rows grid (GitHub-style)
  const { weeks, monthHeaderPositions } = useMemo(() => {
    const cols: (DayCellData | null)[][] = Array.from({ length: 53 }, () => Array(7).fill(null));
    
    heatmapData.cells.forEach((cell) => {
      if (cell.weekIndex >= 0 && cell.weekIndex < 53) {
        cols[cell.weekIndex][cell.dayOfWeek] = cell;
      }
    });

    // Compute exact starting week column for each of the 12 months
    const monthCols: { monthName: string; monthIndex: number; startCol: number; span: number }[] = [];
    
    for (let m = 0; m < 12; m++) {
      const firstDayOfMonth = heatmapData.cells.find((c) => c.monthIndex === m && c.dayOfMonth === 1);
      if (firstDayOfMonth) {
        const startCol = firstDayOfMonth.weekIndex;
        monthCols.push({
          monthName: MONTHS[m],
          monthIndex: m,
          startCol,
          span: 0,
        });
      }
    }

    // Compute spans
    for (let i = 0; i < monthCols.length; i++) {
      const current = monthCols[i];
      const next = monthCols[i + 1];
      current.span = next ? Math.max(2, next.startCol - current.startCol) : 53 - current.startCol;
    }

    return { weeks: cols, monthHeaderPositions: monthCols };
  }, [heatmapData]);

  // Group days by month for the 12-Month Matrix View
  const monthlyData = useMemo(() => {
    const monthGroups: {
      monthIndex: number;
      monthName: string;
      fullName: string;
      days: DayCellData[];
      firstDayOfWeek: number; // 0..6
      totalDays: number;
      activeCount: number;
      adherencePct: number;
      deepWorkTotal: number;
    }[] = [];

    for (let m = 0; m < 12; m++) {
      const monthDays = heatmapData.cells.filter((c) => c.monthIndex === m);
      const firstDay = monthDays[0]?.dayOfWeek ?? 0;
      const activeCount = monthDays.filter((c) => c.intensityLevel > 0).length;
      const deepWorkTotal = monthDays.reduce((acc, c) => acc + c.deepWorkHours, 0);
      const adherencePct = monthDays.length > 0 ? Math.round((activeCount / monthDays.length) * 100) : 0;

      monthGroups.push({
        monthIndex: m,
        monthName: MONTHS[m],
        fullName: MONTH_FULL_NAMES[m],
        days: monthDays,
        firstDayOfWeek: firstDay,
        totalDays: monthDays.length,
        activeCount,
        adherencePct,
        deepWorkTotal: Math.round(deepWorkTotal * 10) / 10,
      });
    }

    return monthGroups;
  }, [heatmapData]);

  return (
    <TiltCard
      tiltIntensity={4}
      glowBorder={true}
      glowColor="emerald"
      highContrast={highContrast}
      interactive={false}
      className="w-full"
    >
      <div className="p-6 sm:p-8 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
                <Calendar className="w-4 h-4" />
              </span>
              <h3 className="text-lg font-semibold text-[var(--text-primary)] tracking-tight font-display">
                365-Day Annual Consistency Heatmap
              </h3>
              <span className="text-[11px] font-medium text-[var(--accent-primary)]">
                Precision Aligned
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Interactive visualization of combined habit executions, deep work intensity, and discipline momentum.
            </p>
          </div>

          {/* Top Controls: View Selector & Year Selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 p-1 bg-[var(--bg-inset)] rounded-xl border border-[var(--border-hairline)] text-xs">
              <button
                onClick={() => {
                  playHapticClick('thock');
                  setViewMode('panorama');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  viewMode === 'panorama'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="53-Week Annual Timeline Panorama"
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span>53-Week</span>
              </button>

              <button
                onClick={() => {
                  playHapticClick('thock');
                  setViewMode('monthly');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  viewMode === 'monthly'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="12-Month Calendar Breakdown"
              >
                <Grid className="w-3.5 h-3.5" />
                <span>12-Month Grid</span>
              </button>

              <button
                onClick={() => {
                  playHapticClick('thock');
                  setViewMode('quarterly');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  viewMode === 'quarterly'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="Quarterly Deep Dive"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Quarterly</span>
              </button>
            </div>

            {/* Year Switcher */}
            <div className="flex items-center gap-1 p-1 bg-[var(--bg-inset)] rounded-xl border border-[var(--border-hairline)] text-xs">
              {[2025, 2026].map((yr) => (
                <button
                  key={yr}
                  onClick={() => setSelectedYear(yr)}
                  className={`px-3 py-1.5 rounded-lg font-semibold tabular-nums transition-colors ${
                    selectedYear === yr
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>

            {/* Clear Button */}
            {onClearHeatmap && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  playHapticClick('thock');
                  setIsClearModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-inset)] hover:bg-rose-500/10 text-[var(--text-secondary)] hover:text-rose-500 border border-[var(--border-hairline)] hover:border-rose-500/30 transition-colors"
                title="Clear 365-Day Annual Heatmap history for a fresh start"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Metric Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-xl bg-[var(--bg-inset)]/60 border border-[var(--border-hairline)]">
            <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider block">
              Active Days
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-semibold font-mono tabular-nums text-[var(--accent-primary)]">
                {heatmapData.activeDaysCount}
              </span>
              <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">/ {heatmapData.totalDays}d</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-inset)]/60 border border-[var(--border-hairline)]">
            <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider block">
              Annual Deep Work
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                {heatmapData.totalAnnualDeepWorkHours}h
              </span>
              <span className="text-xs text-[var(--text-muted)]">logged</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-inset)]/60 border border-[var(--border-hairline)]">
            <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider block">
              Habit Repetitions
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                {heatmapData.totalAnnualHabitChecks}
              </span>
              <span className="text-xs text-[var(--text-muted)]">checks</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-inset)]/60 border border-[var(--border-hairline)]">
            <span className="text-[11px] font-medium text-[var(--text-muted)] uppercase tracking-wider block">
              Discipline Rate
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-semibold font-mono tabular-nums text-[var(--accent-amber)]">
                {heatmapData.averageExecutionRate}%
              </span>
              <span className="text-xs text-[var(--text-muted)]">consistency</span>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* VIEW 1: 53-WEEK PANORAMA (PROPERLY ALIGNED WITH MATHEMATICAL PRECISION) */}
        {/* ------------------------------------------------------------- */}
        {viewMode === 'panorama' && (
          <div className="space-y-2">
            <div className="relative overflow-x-auto pb-3 pt-1 select-none custom-scrollbar">
              <div className="min-w-[840px] px-1">
                {/* 1. Month Header Row - Perfectly aligned to 53 columns */}
                <div className="flex items-center mb-1.5 pl-8">
                  <div className="flex-1 grid grid-cols-[repeat(53,minmax(0,1fr))] gap-[3.5px]">
                    {monthHeaderPositions.map((m) => (
                      <div
                        key={m.monthName}
                        style={{
                          gridColumnStart: m.startCol + 1,
                          gridColumnEnd: `span ${m.span}`,
                        }}
                        className="text-[11px] font-semibold text-[var(--text-secondary)] truncate pl-0.5"
                      >
                        {m.monthName}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Days of Week Column + 53 Weeks Grid */}
                <div className="flex items-start gap-2">
                  {/* Day of Week Row Labels (All 7 Days precisely aligned to each row) */}
                  <div className="grid grid-rows-7 gap-[3.5px] text-[10px] font-semibold text-[var(--text-muted)] select-none shrink-0 w-6 pt-[1px]">
                    <span className="h-[13px] flex items-center text-[9px]">Sun</span>
                    <span className="h-[13px] flex items-center text-[9px] text-[var(--text-secondary)]">Mon</span>
                    <span className="h-[13px] flex items-center text-[9px]">Tue</span>
                    <span className="h-[13px] flex items-center text-[9px] text-[var(--text-secondary)]">Wed</span>
                    <span className="h-[13px] flex items-center text-[9px]">Thu</span>
                    <span className="h-[13px] flex items-center text-[9px] text-[var(--text-secondary)]">Fri</span>
                    <span className="h-[13px] flex items-center text-[9px]">Sat</span>
                  </div>

                  {/* 53 Columns Grid */}
                  <div className="flex-1 grid grid-flow-col grid-rows-7 gap-[3.5px]">
                    {weeks.map((col, colIdx) =>
                      col.map((cell, rowIdx) => {
                        if (!cell) {
                          return (
                            <div
                              key={`empty-${colIdx}-${rowIdx}`}
                              className="w-[13px] h-[13px] rounded-[3px] opacity-0 pointer-events-none"
                            />
                          );
                        }

                        const isClicked = clickedDay?.dateStr === cell.dateStr;

                        return (
                          <motion.button
                            key={cell.dateStr}
                            whileHover={{ scale: 1.2, zIndex: 30 }}
                            whileTap={{ scale: 0.92 }}
                            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                            onClick={() => {
                              setClickedDay(cell);
                              if (onSelectDate) onSelectDate(cell.dateStr);
                            }}
                            onMouseEnter={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setHoveredDay({
                                day: cell,
                                x: rect.left + rect.width / 2,
                                y: rect.top,
                              });
                            }}
                            onMouseLeave={() => setHoveredDay(null)}
                            className={`w-[13px] h-[13px] rounded-[3.5px] border transition-colors duration-150 relative cursor-pointer ${getCellColor(
                              cell.intensityLevel,
                              cell.isToday
                            )} ${
                              isClicked
                                ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-surface)] scale-125 z-20'
                                : ''
                            }`}
                            aria-label={`${cell.dateStr}: ${cell.executionRatePct}% execution`}
                          />
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* VIEW 2: 12-MONTH CALENDAR MATRIX */}
        {/* ------------------------------------------------------------- */}
        {viewMode === 'monthly' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {monthlyData.map((m) => {
              const blanks = Array.from({ length: m.firstDayOfWeek }, (_, i) => i);
              return (
                <div
                  key={m.monthIndex}
                  className="p-4 rounded-xl bg-[var(--bg-inset)]/50 border border-[var(--border-hairline)] space-y-2.5"
                >
                  {/* Month Header & Metric */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-semibold text-[var(--text-primary)] font-sans">
                        {m.fullName}
                      </h4>
                      <span className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                        {m.activeCount}/{m.totalDays} days active
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold font-mono tabular-nums ${
                      m.adherencePct >= 70
                        ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                        : m.adherencePct >= 40
                        ? 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/30'
                        : 'bg-[var(--bg-inset)] text-[var(--text-muted)]'
                    }`}>
                      {m.adherencePct}%
                    </span>
                  </div>

                  {/* Day of Week Headers */}
                  <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-semibold text-[var(--text-muted)] border-b border-[var(--border-hairline)] pb-1">
                    <span>Su</span>
                    <span>Mo</span>
                    <span>Tu</span>
                    <span>We</span>
                    <span>Th</span>
                    <span>Fr</span>
                    <span>Sa</span>
                  </div>

                  {/* Calendar Days Matrix */}
                  <div className="grid grid-cols-7 gap-1">
                    {blanks.map((b) => (
                      <div key={`blank-${b}`} className="w-full aspect-square" />
                    ))}

                    {m.days.map((cell) => {
                      const isClicked = clickedDay?.dateStr === cell.dateStr;
                      return (
                        <motion.button
                          key={cell.dateStr}
                          whileHover={{ scale: 1.2, zIndex: 20 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={() => {
                            setClickedDay(cell);
                            if (onSelectDate) onSelectDate(cell.dateStr);
                          }}
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredDay({
                              day: cell,
                              x: rect.left + rect.width / 2,
                              y: rect.top,
                            });
                          }}
                          onMouseLeave={() => setHoveredDay(null)}
                          className={`w-full aspect-square rounded-[4px] border text-[10px] font-mono tabular-nums font-semibold flex items-center justify-center transition-colors ${getCellColor(
                            cell.intensityLevel,
                            cell.isToday
                          )} ${
                            isClicked
                              ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-surface)] scale-110 z-10'
                              : ''
                          }`}
                        >
                          {cell.dayOfMonth}
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-hairline)] font-mono tabular-nums">
                    <span>{m.deepWorkTotal}h deep work</span>
                    <button
                      onClick={() => onSelectDate && onSelectDate(`${selectedYear}-${String(m.monthIndex + 1).padStart(2, '0')}-01`)}
                      className="text-[var(--accent-primary)] hover:underline flex items-center gap-0.5"
                    >
                      Focus <ArrowRight className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* VIEW 3: QUARTERLY DEEP DIVE (Q1, Q2, Q3, Q4) */}
        {/* ------------------------------------------------------------- */}
        {viewMode === 'quarterly' && (
          <div className="space-y-4">
            {/* Quarter Selector */}
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { q: 1, label: 'Q1 (Jan – Mar)' },
                { q: 2, label: 'Q2 (Apr – Jun)' },
                { q: 3, label: 'Q3 (Jul – Sep)' },
                { q: 4, label: 'Q4 (Oct – Dec)' },
              ].map((quarter) => (
                <button
                  key={quarter.q}
                  onClick={() => {
                    playHapticClick('thock');
                    setSelectedQuarter(quarter.q);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    selectedQuarter === quarter.q
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                      : 'bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)]'
                  }`}
                >
                  {quarter.label}
                </button>
              ))}
            </div>

            {/* 3 Months for Selected Quarter */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {monthlyData
                .filter((m) => Math.floor(m.monthIndex / 3) + 1 === selectedQuarter)
                .map((m) => {
                  const blanks = Array.from({ length: m.firstDayOfWeek }, (_, i) => i);
                  return (
                    <div
                      key={m.monthIndex}
                      className="p-4 rounded-xl bg-[var(--bg-inset)]/50 border border-[var(--border-hairline)] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-semibold text-[var(--text-primary)] font-sans">
                            {m.fullName} {selectedYear}
                          </h4>
                          <p className="text-[11px] text-[var(--text-muted)] font-mono tabular-nums mt-0.5">
                            {m.activeCount} active days • {m.deepWorkTotal}h deep work
                          </p>
                        </div>
                        <span className="text-sm font-semibold font-mono tabular-nums text-[var(--accent-primary)]">
                          {m.adherencePct}%
                        </span>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[var(--text-muted)] border-b border-[var(--border-hairline)] pb-1">
                        <span>Sun</span>
                        <span>Mon</span>
                        <span>Tue</span>
                        <span>Wed</span>
                        <span>Thu</span>
                        <span>Fri</span>
                        <span>Sat</span>
                      </div>

                      <div className="grid grid-cols-7 gap-1.5">
                        {blanks.map((b) => (
                          <div key={`qblank-${b}`} className="w-full aspect-square" />
                        ))}
                        {m.days.map((cell) => {
                          const isClicked = clickedDay?.dateStr === cell.dateStr;
                          return (
                            <motion.button
                              key={cell.dateStr}
                              whileHover={{ scale: 1.2, zIndex: 20 }}
                              whileTap={{ scale: 0.92 }}
                              onClick={() => {
                                setClickedDay(cell);
                                if (onSelectDate) onSelectDate(cell.dateStr);
                              }}
                              onMouseEnter={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                setHoveredDay({
                                  day: cell,
                                  x: rect.left + rect.width / 2,
                                  y: rect.top,
                                });
                              }}
                              onMouseLeave={() => setHoveredDay(null)}
                              className={`w-full aspect-square rounded-md border text-[11px] font-mono tabular-nums font-semibold flex items-center justify-center transition-colors ${getCellColor(
                                cell.intensityLevel,
                                cell.isToday
                              )} ${
                                isClicked
                                  ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-surface)] scale-110 z-10'
                                  : ''
                              }`}
                            >
                              {cell.dayOfMonth}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Selected Day Quick Inspector Banner */}
        {clickedDay && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-hairline)] shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2 font-sans">
                  <span>
                    {formatYMDToDisplay(clickedDay.dateStr, {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  {clickedDay.isToday && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] font-semibold">
                      Today
                    </span>
                  )}
                </h4>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)] mt-1">
                  <span>
                    Habits: <strong className="text-[var(--accent-primary)] font-mono tabular-nums">{clickedDay.completedHabitsCount}/{clickedDay.totalHabitsCount}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Deep Work: <strong className="text-[var(--text-primary)] font-mono tabular-nums">{clickedDay.deepWorkHours}h</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Score: <strong className="text-[var(--accent-amber)] font-mono tabular-nums">{clickedDay.executionRatePct}%</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {onSelectDate && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    playHapticClick('thock');
                    onSelectDate(clickedDay.dateStr);
                  }}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Open Day Routine</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </div>
          </motion.div>
        )}

        {/* Tooltip Popup on Hover */}
        <AnimatePresence>
          {hoveredDay && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-full -mt-2 p-3.5 rounded-xl bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] shadow-2xl min-w-[210px]"
              style={{
                left: `${hoveredDay.x}px`,
                top: `${hoveredDay.y}px`,
              }}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-1.5">
                  <span className="text-xs font-semibold text-[var(--text-primary)] font-mono tabular-nums">
                    {formatYMDToDisplay(hoveredDay.day.dateStr, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] tabular-nums">
                    {hoveredDay.day.executionRatePct}%
                  </span>
                </div>

                <div className="space-y-1 text-xs text-[var(--text-secondary)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)] flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-[var(--accent-primary)]" /> Habits:
                    </span>
                    <span className="font-semibold text-[var(--text-primary)] font-mono tabular-nums">
                      {hoveredDay.day.completedHabitsCount} / {hoveredDay.day.totalHabitsCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[var(--text-muted)] flex items-center gap-1">
                      <Zap className="w-3 h-3 text-[var(--accent-amber)]" /> Deep Work:
                    </span>
                    <span className="font-semibold text-[var(--text-primary)] font-mono tabular-nums">
                      {hoveredDay.day.deepWorkHours} hrs
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Heatmap Footer Legend */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 text-[var(--text-muted)]" />
            <span>Click any day to inspect details or open routine</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">Less</span>
            <div className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-[3px] bg-[var(--bg-inset)] border border-[var(--border-hairline)]" title="0% Completed" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-[#2f6f52]/20 dark:bg-[#78b896]/20 border border-[#2f6f52]/30 dark:border-[#78b896]/30" title="1-25% Completed" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-[#2f6f52]/45 dark:bg-[#78b896]/45 border border-[#2f6f52]/55 dark:border-[#78b896]/55" title="26-50% Completed" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-[#2f6f52]/75 dark:bg-[#78b896]/75 border border-[#2f6f52]/80 dark:border-[#78b896]/80" title="51-75% Completed" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-[var(--accent-primary)] border border-[var(--accent-primary)]" title="76-100% Completed" />
            </div>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">More</span>
          </div>
        </div>
      </div>

      {/* Confirm Clear Heatmap History Modal */}
      {isClearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2 font-display">
              <Trash2 className="w-4 h-4 text-rose-500" />
              Clear Annual Heatmap?
            </h4>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              This will clear all 365-day habit check history, logged deep work sessions, and daily ratings across the year for a completely blank fresh start.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsClearModalOpen(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-inset)]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onClearHeatmap) {
                    onClearHeatmap();
                  }
                  setIsClearModalOpen(false);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
              >
                Clear Heatmap
              </button>
            </div>
          </div>
        </div>
      )}
    </TiltCard>
  );
};
