import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HabitItem, RoutineTask, DailyFocusRating } from '../types';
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
  habitRecords: { [monthKey: string]: { [habitId: string]: { [day: number]: boolean } } };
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
  xpEarned: number;
  rating?: number;
  isToday?: boolean;
  isFuture?: boolean;
}

type HeatmapViewMode = 'panorama' | 'monthly' | 'quarterly';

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

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthFullNames = [
    'January', 'February', 'March', 'April', 'May', 'June', 
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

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
      const xpEarned = isFuture ? 0 : completedHabits * 15 + Math.round(deepWorkHours * 25) + (executionRate === 100 ? 250 : 50);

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
        xpEarned,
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

  // Intensity color map
  const getCellColor = (level: 0 | 1 | 2 | 3 | 4, isToday = false) => {
    let base = '';
    switch (level) {
      case 0:
        base = 'bg-slate-100 dark:bg-[#182133] border-slate-200/60 dark:border-slate-800 text-slate-400';
        break;
      case 1:
        base = 'bg-emerald-950/80 dark:bg-emerald-950/90 border-emerald-800/80 text-emerald-300';
        break;
      case 2:
        base = 'bg-emerald-700 dark:bg-emerald-700 border-emerald-600 text-white';
        break;
      case 3:
        base = 'bg-emerald-500 dark:bg-emerald-500 border-emerald-400 text-white shadow-[0_0_8px_rgba(16,185,129,0.35)]';
        break;
      case 4:
        base = 'bg-emerald-400 dark:bg-[#10b981] border-emerald-300 text-white shadow-[0_0_12px_rgba(16,185,129,0.6)]';
        break;
      default:
        base = 'bg-slate-100 dark:bg-slate-800';
    }
    if (isToday) {
      base += ' ring-2 ring-cyan-400 ring-offset-1 dark:ring-offset-[#0b1329]';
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
          monthName: months[m],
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
  }, [heatmapData, months]);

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
        monthName: months[m],
        fullName: monthFullNames[m],
        days: monthDays,
        firstDayOfWeek: firstDay,
        totalDays: monthDays.length,
        activeCount,
        adherencePct,
        deepWorkTotal: Math.round(deepWorkTotal * 10) / 10,
      });
    }

    return monthGroups;
  }, [heatmapData, months, monthFullNames]);

  return (
    <TiltCard
      tiltIntensity={4}
      glowBorder={true}
      glowColor="emerald"
      highContrast={highContrast}
      interactive={false}
      className="w-full"
    >
      <div className="p-6 sm:p-7 space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20 shadow-xs">
                <Calendar className="w-4 h-4" />
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                365-Day Annual Consistency Heatmap
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 uppercase tracking-wider">
                Precision Aligned
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Interactive visualization of combined habit executions, deep work intensity, and discipline momentum.
            </p>
          </div>

          {/* Top Controls: View Selector & Year Selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              <button
                onClick={() => {
                  playHapticClick('thock');
                  setViewMode('panorama');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'panorama'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'monthly'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                  viewMode === 'quarterly'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Quarterly Deep Dive"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Quarterly</span>
              </button>
            </div>

            {/* Year Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              {[2025, 2026].map((yr) => (
                <button
                  key={yr}
                  onClick={() => setSelectedYear(yr)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                    selectedYear === yr
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>

            {/* Clear Button */}
            {onClearHeatmap && (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  playHapticClick('thock');
                  setIsClearModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-red-50 dark:bg-slate-900/80 dark:hover:bg-red-950/40 text-slate-700 hover:text-red-600 dark:text-slate-300 dark:hover:text-red-400 border border-slate-300/80 hover:border-red-200 dark:border-slate-800 dark:hover:border-red-900/50 transition-colors shadow-xs"
                title="Clear 365-Day Annual Heatmap history for a fresh start"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Metric Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
              Active Days
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {heatmapData.activeDaysCount}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-300">/ {heatmapData.totalDays}d</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
              Annual Deep Work
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-bold font-mono text-cyan-600 dark:text-cyan-400">
                {heatmapData.totalAnnualDeepWorkHours}h
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-300">logged</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
              Habit Repetitions
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-bold font-mono text-indigo-600 dark:text-indigo-400">
                {heatmapData.totalAnnualHabitChecks}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-300">checks</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800/80">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
              Discipline Rate
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-bold font-mono text-orange-500 dark:text-orange-400">
                {heatmapData.averageExecutionRate}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-300">consistency</span>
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
                        className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate pl-0.5"
                      >
                        {m.monthName}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Days of Week Column + 53 Weeks Grid */}
                <div className="flex items-start gap-2">
                  {/* Day of Week Row Labels (All 7 Days precisely aligned to each row) */}
                  <div className="grid grid-rows-7 gap-[3.5px] text-[10px] font-bold text-slate-500 dark:text-slate-400 select-none shrink-0 w-6 pt-[1px]">
                    <span className="h-[13px] flex items-center text-[9px]">Sun</span>
                    <span className="h-[13px] flex items-center text-[9px] text-slate-700 dark:text-slate-300">Mon</span>
                    <span className="h-[13px] flex items-center text-[9px]">Tue</span>
                    <span className="h-[13px] flex items-center text-[9px] text-slate-700 dark:text-slate-300">Wed</span>
                    <span className="h-[13px] flex items-center text-[9px]">Thu</span>
                    <span className="h-[13px] flex items-center text-[9px] text-slate-700 dark:text-slate-300">Fri</span>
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

                        const isHovered = hoveredDay?.day.dateStr === cell.dateStr;
                        const isClicked = clickedDay?.dateStr === cell.dateStr;

                        return (
                          <motion.button
                            key={cell.dateStr}
                            whileHover={{ scale: 1.45, zIndex: 30 }}
                            whileTap={{ scale: 0.9 }}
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
                            className={`w-[13px] h-[13px] rounded-[3.5px] border transition-all duration-150 relative cursor-pointer ${getCellColor(
                              cell.intensityLevel,
                              cell.isToday
                            )} ${
                              isClicked
                                ? 'ring-2 ring-cyan-400 ring-offset-1 dark:ring-offset-slate-900 scale-125 z-20'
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
        {/* VIEW 2: 12-MONTH CALENDAR MATRIX (CLEAN, ACCURATE MONTH CARDS) */}
        {/* ------------------------------------------------------------- */}
        {viewMode === 'monthly' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {monthlyData.map((m) => {
              const blanks = Array.from({ length: m.firstDayOfWeek }, (_, i) => i);
              return (
                <div
                  key={m.monthIndex}
                  className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-[#0c1427] border border-slate-200/80 dark:border-slate-800 space-y-2.5 shadow-xs"
                >
                  {/* Month Header & Metric */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        {m.fullName}
                      </h4>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                        {m.activeCount}/{m.totalDays} days active
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono ${
                      m.adherencePct >= 70
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        : m.adherencePct >= 40
                        ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                        : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}>
                      {m.adherencePct}%
                    </span>
                  </div>

                  {/* Day of Week Headers */}
                  <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200/60 dark:border-slate-800/80 pb-1">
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
                          whileHover={{ scale: 1.25, zIndex: 20 }}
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
                          className={`w-full aspect-square rounded-[4px] border text-[10px] font-mono font-bold flex items-center justify-center transition-all ${getCellColor(
                            cell.intensityLevel,
                            cell.isToday
                          )} ${
                            isClicked
                              ? 'ring-2 ring-cyan-400 ring-offset-1 dark:ring-offset-slate-900 scale-110 z-10'
                              : ''
                          }`}
                        >
                          {cell.dayOfMonth}
                        </motion.button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/40 dark:border-slate-800/60 font-mono">
                    <span>{m.deepWorkTotal}h deep work</span>
                    <button
                      onClick={() => onSelectDate && onSelectDate(`${selectedYear}-${String(m.monthIndex + 1).padStart(2, '0')}-01`)}
                      className="text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-0.5"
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
            <div className="flex items-center gap-2">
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
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedQuarter === quarter.q
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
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
                      className="p-4 rounded-2xl bg-slate-50/90 dark:bg-[#0c1427] border border-slate-200/80 dark:border-slate-800 space-y-3 shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {m.fullName} {selectedYear}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                            {m.activeCount} active days • {m.deepWorkTotal}h deep work
                          </p>
                        </div>
                        <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                          {m.adherencePct}%
                        </span>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200/60 dark:border-slate-800/80 pb-1">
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
                              whileHover={{ scale: 1.25, zIndex: 20 }}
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
                              className={`w-full aspect-square rounded-md border text-[11px] font-mono font-bold flex items-center justify-center transition-all ${getCellColor(
                                cell.intensityLevel,
                                cell.isToday
                              )} ${
                                isClicked
                                  ? 'ring-2 ring-cyan-400 ring-offset-1 dark:ring-offset-slate-900 scale-110 z-10'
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
            className="p-4 rounded-2xl bg-gradient-to-r from-cyan-500/10 via-emerald-500/10 to-indigo-500/10 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>
                    {formatYMDToDisplay(clickedDay.dateStr, {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  {clickedDay.isToday && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 font-bold">
                      Today
                    </span>
                  )}
                </h4>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 mt-1">
                  <span>
                    Habits: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{clickedDay.completedHabitsCount}/{clickedDay.totalHabitsCount}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Deep Work: <strong className="text-cyan-600 dark:text-cyan-400 font-mono">{clickedDay.deepWorkHours}h</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Score: <strong className="text-orange-500 font-mono">{clickedDay.executionRatePct}%</strong>
                  </span>
                  <span>•</span>
                  <span>
                    XP: <strong className="text-amber-500 font-mono">+{clickedDay.xpEarned}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {onSelectDate && (
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    playHapticClick('thock');
                    onSelectDate(clickedDay.dateStr);
                  }}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-950/20 transition-all flex items-center justify-center gap-1.5"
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
              initial={{ opacity: 0, y: 6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              transition={{ duration: 0.12 }}
              className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-full -mt-2 p-3.5 rounded-2xl bg-slate-900/95 dark:bg-[#080d1a]/95 text-white border border-slate-700 shadow-2xl backdrop-blur-md min-w-[210px]"
              style={{
                left: `${hoveredDay.x}px`,
                top: `${hoveredDay.y}px`,
              }}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                  <span className="text-xs font-bold text-white font-mono">
                    {formatYMDToDisplay(hoveredDay.day.dateStr, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {hoveredDay.day.executionRatePct}% Rate
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Habits:
                    </span>
                    <span className="font-semibold text-white font-mono">
                      {hoveredDay.day.completedHabitsCount} / {hoveredDay.day.totalHabitsCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Zap className="w-3 h-3 text-cyan-400" /> Deep Work:
                    </span>
                    <span className="font-semibold text-white font-mono">
                      {hoveredDay.day.deepWorkHours} hrs
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-400" /> XP Earned:
                    </span>
                    <span className="font-semibold text-amber-400 font-mono">
                      +{hoveredDay.day.xpEarned} XP
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Heatmap Footer Legend */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            <span>Click any day to inspect details or open routine</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">Less</span>
            <div className="flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded-[3px] bg-slate-100 dark:bg-[#182133] border border-slate-200/50 dark:border-slate-800/80" title="0% Completed" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-emerald-950/80 dark:bg-emerald-950/90 border border-emerald-800/80" title="1-25% Completed" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-emerald-700 dark:bg-emerald-700 border border-emerald-600" title="26-50% Completed" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-emerald-500 dark:bg-emerald-500 border border-emerald-400" title="51-75% Completed" />
              <span className="w-3.5 h-3.5 rounded-[3px] bg-emerald-400 dark:bg-[#10b981] border border-emerald-300" title="76-100% Completed" />
            </div>
            <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">More</span>
          </div>
        </div>
      </div>

      {/* Confirm Clear Heatmap History Modal */}
      {isClearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-500" />
              Clear Annual Heatmap?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              This will clear all 365-day habit check history, logged deep work sessions, and daily ratings across the year for a completely blank fresh start.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsClearModalOpen(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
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
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 shadow-sm"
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
