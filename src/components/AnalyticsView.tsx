import React from 'react';
import { motion } from 'motion/react';
import { HabitItem, RoutineTask, DailyFocusRating, UserProfile, ActiveTab } from '../types';
import { 
  BarChart3, 
  PieChart as PieIcon, 
  TrendingUp, 
  Flame, 
  Trophy, 
  Calendar, 
  CheckCircle2, 
  Target,
  Zap,
  Brain,
  Sparkles,
  Share2
} from 'lucide-react';
import { calculateDurationHours, getDaysInMonth } from '../lib/utils';
import { CATEGORY_COLORS } from '../data';
import { TiltCard } from './motion/TiltCard';
import { AnimatedCounter } from './motion/AnimatedCounter';
import { AnnualHeatmap } from './AnnualHeatmap';
import { playHapticClick } from '../services/soundService';

interface AnalyticsViewProps {
  selectedMonth: string;
  habits: HabitItem[];
  habitData: { [habitId: string]: { [day: number]: boolean } };
  habitRecords?: { [monthKey: string]: { [habitId: string]: { [day: number]: boolean } } };
  allTasks: { [dateStr: string]: RoutineTask[] };
  dailyRatings: { [dateStr: string]: DailyFocusRating };
  highContrast: boolean;
  currentUser?: UserProfile | null;
  onNavigateTab?: (tab: ActiveTab) => void;
  onSelectDate?: (dateStr: string) => void;
  onOpenShareModal?: () => void;
  onClearHeatmap?: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  selectedMonth,
  habits = [],
  habitData = {},
  habitRecords = {},
  allTasks = {},
  dailyRatings = {},
  highContrast,
  currentUser = null,
  onNavigateTab,
  onSelectDate,
  onOpenShareModal,
  onClearHeatmap,
}) => {
  const safeHabits = Array.isArray(habits) ? habits : [];
  const safeHabitData = habitData && typeof habitData === 'object' ? habitData : {};
  const safeAllTasks = allTasks && typeof allTasks === 'object' ? allTasks : {};
  const safeDailyRatings = dailyRatings && typeof dailyRatings === 'object' ? dailyRatings : {};

  const [yearStr, monthStr] = (selectedMonth || '2026-08').split('-');
  const year = parseInt(yearStr, 10) || new Date().getFullYear();
  const monthIndex = (parseInt(monthStr, 10) || 1) - 1;
  const totalDays = getDaysInMonth(year, monthIndex);

  // 1. Calculate Category Time Distribution (Donut Chart)
  const categoryHours: Record<string, number> = {
    deep_work: 0,
    study: 0,
    health: 0,
    admin: 0,
    leisure: 0,
  };

  Object.entries(safeAllTasks).forEach(([dateStr, taskList]) => {
    if (dateStr.startsWith(selectedMonth) && Array.isArray(taskList)) {
      (taskList as RoutineTask[]).forEach((t) => {
        if (t.status === 'completed' || t.status === 'in_progress') {
          const duration = calculateDurationHours(t.startTime, t.endTime);
          categoryHours[t.category] = (categoryHours[t.category] || 0) + duration;
        }
      });
    }
  });

  const totalLoggedHours = Object.values(categoryHours).reduce((a, b) => a + b, 0) || 1;

  // Prepare SVG Donut slices
  let cumulativeAngle = 0;
  const donutSlices = Object.entries(categoryHours).map(([cat, hours]) => {
    const percentage = hours / totalLoggedHours;
    const strokeDash = percentage * 100;
    const strokeOffset = 100 - cumulativeAngle;
    cumulativeAngle += strokeDash;
    return {
      category: cat,
      hours,
      percentage: Math.round(percentage * 100),
      color: CATEGORY_COLORS[cat]?.hex || '#94a3b8',
      strokeDash,
      strokeOffset,
    };
  });

  // 2. 30-Day Consistency Trendline Curve
  const dailyHabitCompletions = Array.from({ length: totalDays }, (_, i) => {
    const day = i + 1;
    let completedOnDay = 0;
    safeHabits.forEach((h) => {
      if (safeHabitData[h.id]?.[day]) {
        completedOnDay++;
      }
    });
    const maxHabits = safeHabits.length || 1;
    const completionPct = Math.round((completedOnDay / maxHabits) * 100);
    return { day, count: completedOnDay, percentage: completionPct };
  });

  // Generate SVG path for 30-day consistency curve
  const graphWidth = 600;
  const graphHeight = 180;
  const paddingX = 20;
  const paddingY = 20;
  const usableWidth = graphWidth - paddingX * 2;
  const usableHeight = graphHeight - paddingY * 2;

  const points = dailyHabitCompletions.map((d, index) => {
    const x = paddingX + (index / Math.max(1, totalDays - 1)) * usableWidth;
    const y = graphHeight - paddingY - (d.percentage / 100) * usableHeight;
    return { x, y, day: d.day, percentage: d.percentage };
  });

  const linePath = points.length > 1
    ? points.reduce((acc, curr, i, arr) => {
        if (i === 0) return `M ${curr.x} ${curr.y}`;
        const prev = arr[i - 1];
        const cp1x = prev.x + (curr.x - prev.x) / 2;
        const cp1y = prev.y;
        const cp2x = prev.x + (curr.x - prev.x) / 2;
        const cp2y = curr.y;
        return `${acc} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${curr.x} ${curr.y}`;
      }, '')
    : '';

  const areaPath = points.length > 1
    ? `${linePath} L ${points[points.length - 1].x} ${graphHeight - paddingY} L ${points[0].x} ${graphHeight - paddingY} Z`
    : '';

  // 3. Habit Adherence Bar Chart (Completed Days vs Target Days)
  const habitAdherences = safeHabits.map((h) => {
    const daysObj = safeHabitData[h.id] || {};
    let completed = 0;
    for (let d = 1; d <= totalDays; d++) {
      if (daysObj[d]) completed++;
    }
    const target = h.targetDays || 25;
    const adherenceRate = Math.min(100, Math.round((completed / target) * 100));
    return {
      habit: h,
      completed,
      target,
      adherenceRate,
    };
  });

  // Calculate Overall Monthly Discipline Score
  const avgHabitAdherence = habitAdherences.length > 0 
    ? Math.round(habitAdherences.reduce((acc, h) => acc + h.adherenceRate, 0) / habitAdherences.length)
    : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner with Share Card Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Performance & Habit Analytics
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Systematic metrics, cognitive distribution, and 365-day discipline records.
          </p>
        </div>

        {onOpenShareModal && (
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => { playHapticClick('thock'); onOpenShareModal(); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white shadow-lg shadow-cyan-950/40 transition-all"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Achievement Card</span>
          </motion.button>
        )}
      </div>

      {/* Top Overview Metric Bento Cards with 3D Tilt */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <TiltCard glowBorder={true} glowColor="cyan" tiltIntensity={10} highContrast={highContrast}>
          <div className="p-5">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Overall Adherence</span>
              <div className="p-2 rounded-xl bg-cyan-100 dark:bg-cyan-900/40 text-cyan-600 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-800/60 shadow-xs">
                <Trophy className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
                <AnimatedCounter value={avgHabitAdherence} suffix="%" />
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
                {avgHabitAdherence >= 80 ? 'Elite Tier' : 'In Progress'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">Across all {safeHabits.length} monthly routines</p>
          </div>
        </TiltCard>

        <TiltCard glowBorder={true} glowColor="indigo" tiltIntensity={10} highContrast={highContrast}>
          <div className="p-5">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Deep Work Hours</span>
              <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 shadow-xs">
                <Zap className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
                <AnimatedCounter value={Math.round(categoryHours.deep_work * 10) / 10} decimals={1} suffix="h" />
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-300">logged</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">High-leverage focused execution</p>
          </div>
        </TiltCard>

        <TiltCard glowBorder={true} glowColor="cyan" tiltIntensity={10} highContrast={highContrast}>
          <div className="p-5">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Total Block Hours</span>
              <div className="p-2 rounded-xl bg-sky-100 dark:bg-sky-900/40 text-sky-600 dark:text-sky-400 border border-sky-200/60 dark:border-sky-800/60 shadow-xs">
                <BarChart3 className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-bold font-mono text-slate-900 dark:text-white">
                <AnimatedCounter value={Math.round(totalLoggedHours * 10) / 10} decimals={1} suffix="h" />
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-300">total time</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">Structured intentional living</p>
          </div>
        </TiltCard>

        <TiltCard glowBorder={true} glowColor="emerald" tiltIntensity={10} highContrast={highContrast}>
          <div className="p-5">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Active Month</span>
              <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60 shadow-xs">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 dark:text-white">
                {new Date(year, monthIndex).toLocaleString('default', { month: 'short', year: 'numeric' })}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">{totalDays} days in measurement cycle</p>
          </div>
        </TiltCard>
      </div>

      {/* 3. GitHub-Style 365-Day Annual Consistency Heatmap */}
      <AnnualHeatmap
        year={year}
        habits={safeHabits}
        habitRecords={habitRecords}
        allTasks={safeAllTasks}
        dailyRatings={safeDailyRatings}
        highContrast={highContrast}
        onSelectDate={onSelectDate}
        onClearHeatmap={onClearHeatmap}
      />

      {/* 4. Donut + Consistency Trendline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Time Distribution Donut Chart */}
        <TiltCard tiltIntensity={6} highContrast={highContrast} interactive={false}>
          <div className="p-6 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                  <PieIcon className="w-4 h-4 text-cyan-500" /> Time Distribution
                </h3>
                <span className="text-xs text-slate-600 dark:text-slate-300 font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/60">
                  {Math.round(totalLoggedHours)} hrs
                </span>
              </div>

              {/* Custom SVG Donut */}
              <div className="flex items-center justify-center my-4 relative">
                <svg width="180" height="180" viewBox="0 0 42 42" className="transform -rotate-90">
                  <circle cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="currentColor" strokeWidth="6" className="text-slate-100 dark:text-slate-800/80" />
                  {donutSlices.map((slice, idx) => (
                    <circle
                      key={idx}
                      cx="21"
                      cy="21"
                      r="15.91549430918954"
                      fill="transparent"
                      stroke={slice.color}
                      strokeWidth="6"
                      strokeDasharray={`${slice.strokeDash} ${100 - slice.strokeDash}`}
                      strokeDashoffset={slice.strokeOffset}
                      className="transition-all duration-700 ease-out"
                    />
                  ))}
                </svg>

                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-bold font-mono text-slate-900 dark:text-white">
                    {Math.round(totalLoggedHours)}h
                  </span>
                  <span className="text-[10px] text-slate-600 dark:text-slate-300 font-medium">Logged</span>
                </div>
              </div>

              {/* Category Legend */}
              <div className="space-y-2 mt-4">
                {donutSlices.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-slate-700 dark:text-slate-300 capitalize">{item.category.replace('_', ' ')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-600 dark:text-slate-300">{Math.round(item.hours * 10) / 10}h</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white w-8 text-right">{item.percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TiltCard>

        {/* 30-Day Consistency Trendline Curve */}
        <div className="lg:col-span-2">
          <TiltCard tiltIntensity={6} highContrast={highContrast} interactive={false}>
            <div className="p-6 flex flex-col justify-between h-full">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-emerald-500" /> 30-Day Consistency Trendline
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Daily habit completion percentage across the active month
                    </p>
                  </div>
                  <span className="text-xs font-mono text-emerald-500 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/60">
                    Avg: {avgHabitAdherence}%
                  </span>
                </div>

                {/* SVG Curve Canvas */}
                <div className="w-full overflow-hidden my-2">
                  <svg viewBox={`0 0 ${graphWidth} ${graphHeight}`} className="w-full h-44 overflow-visible">
                    <defs>
                      <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Grid lines */}
                    {[0, 25, 50, 75, 100].map((pct) => {
                      const yPos = graphHeight - paddingY - (pct / 100) * usableHeight;
                      return (
                        <g key={pct}>
                          <line x1={paddingX} y1={yPos} x2={graphWidth - paddingX} y2={yPos} stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" className="text-slate-200 dark:text-slate-800" />
                          <text x={paddingX - 4} y={yPos + 3} textAnchor="end" className="text-[9px] fill-slate-600 dark:fill-slate-300 font-mono">
                            {pct}%
                          </text>
                        </g>
                      );
                    })}

                    {/* Area fill */}
                    {areaPath && <path d={areaPath} fill="url(#curveGradient)" />}

                    {/* Glowing Stroke Line */}
                    {linePath && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke="#06b6d4"
                        strokeWidth="3"
                        strokeLinecap="round"
                        className="drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]"
                      />
                    )}

                    {/* Data Points */}
                    {points.map((p, idx) => (
                      <circle
                        key={idx}
                        cx={p.x}
                        cy={p.y}
                        r="3.5"
                        className="fill-cyan-500 stroke-white dark:stroke-slate-900 stroke-2 transition-all hover:r-5 cursor-pointer"
                      >
                        <title>Day {p.day}: {p.percentage}%</title>
                      </circle>
                    ))}
                  </svg>
                </div>
              </div>

              <div className="flex justify-between items-center text-[11px] text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-100 dark:border-slate-800">
                <span>Day 1</span>
                <span>Day {Math.round(totalDays / 2)}</span>
                <span>Day {totalDays}</span>
              </div>
            </div>
          </TiltCard>
        </div>
      </div>

      {/* 5. Habit Adherence Breakdown Bar Chart */}
      <TiltCard tiltIntensity={6} highContrast={highContrast} interactive={false}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-500" /> Habit Target Adherence Breakdown
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Completed days vs required monthly targets for each discipline
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {habitAdherences.map(({ habit, completed, target, adherenceRate }) => {
              const isGoalMet = completed >= target;
              return (
                <div key={habit.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: habit.color }} />
                      <span className="font-semibold text-slate-900 dark:text-white">{habit.name}</span>
                      <span className="text-[10px] text-slate-600 dark:text-slate-300 capitalize">({habit.category.replace('_', ' ')})</span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-600 dark:text-slate-300">
                        {completed} / {target} days
                      </span>
                      <span
                        className={`font-mono font-bold w-12 text-right ${
                          isGoalMet ? 'text-emerald-500 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {adherenceRate}%
                      </span>
                    </div>
                  </div>

                  <div className="w-full bg-slate-100 dark:bg-slate-800/80 h-2.5 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        backgroundColor: isGoalMet ? '#10b981' : habit.color,
                        boxShadow: isGoalMet ? '0 0 10px rgba(16,185,129,0.4)' : undefined,
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${adherenceRate}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </TiltCard>
    </div>
  );
};
