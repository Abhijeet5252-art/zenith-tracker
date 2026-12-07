import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import {
  HabitItem,
  RoutineTask,
  DailyFocusRating,
  UserProfile,
  ActiveTab,
  DayHabitState,
  AppState,
  SkillAuditProject,
} from '../types';
import {
  BarChart3,
  PieChart as PieIcon,
  TrendingUp,
  CheckCircle2,
  Calendar,
  Target,
  Zap,
  Share2,
  ShieldCheck,
  BookOpen,
  Hammer,
} from 'lucide-react';
import { calculateDurationHours, getDaysInMonth } from '../lib/utils';
import { CATEGORY_COLORS } from '../data';
import { TiltCard } from './motion/TiltCard';
import { AnimatedCounter } from './motion/AnimatedCounter';
import { AnnualHeatmap } from './AnnualHeatmap';
import { playHapticClick } from '../services/soundService';

const REALITY_DONUT_DATA = [
  { name: 'Fixed (College / Job)', hours: 8, color: '#6b756f', desc: 'Non-negotiable institutional commitment' },
  { name: 'Restorative Sleep', hours: 7, color: '#4f6d5c', desc: 'Circadian neuro-regeneration' },
  { name: 'Rest & Fitness', hours: 5, color: '#78b896', desc: 'Physical movement, meals & recovery' },
  { name: 'Golden Hours (5–9 AM)', hours: 4, color: '#e0a958', desc: 'High-leverage deep building block' },
];

const DEFAULT_SKILL_PROJECTS: SkillAuditProject[] = [
  { id: 'proj_1', name: 'Distributed Systems', category: 'Engineering', demand: 94, monetization: 88, scalability: 92, sustainability: 85 },
  { id: 'proj_2', name: 'Applied AI Systems', category: 'AI Lab', demand: 98, monetization: 90, scalability: 95, sustainability: 82 },
  { id: 'proj_3', name: 'Web UX & Performance', category: 'Frontend', demand: 86, monetization: 80, scalability: 84, sustainability: 90 },
];

interface AnalyticsViewProps {
  selectedMonth: string;
  habits: HabitItem[];
  habitData: { [habitId: string]: DayHabitState };
  habitRecords?: { [monthKey: string]: { [habitId: string]: DayHabitState } };
  allTasks: { [dateStr: string]: RoutineTask[] };
  dailyRatings: { [dateStr: string]: DailyFocusRating };
  highContrast: boolean;
  currentUser?: UserProfile | null;
  appState?: AppState;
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
  appState,
  onSelectDate,
  onOpenShareModal,
  onClearHeatmap,
}) => {
  const safeHabits = Array.isArray(habits) ? habits : [];
  const safeHabitData = habitData && typeof habitData === 'object' ? habitData : {};
  const safeAllTasks = allTasks && typeof allTasks === 'object' ? allTasks : {};
  const safeDailyRatings = dailyRatings && typeof dailyRatings === 'object' ? dailyRatings : {};

  const [selectedProjectId, setSelectedProjectId] = useState<string>(DEFAULT_SKILL_PROJECTS[0].id);

  const [yearStr, monthStr] = (selectedMonth || '2026-08').split('-');
  const year = parseInt(yearStr, 10) || new Date().getFullYear();
  const monthIndex = (parseInt(monthStr, 10) || 1) - 1;
  const totalDays = getDaysInMonth(year, monthIndex);

  // 1. Category Time Distribution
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

  const linePath =
    points.length > 1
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

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${graphHeight - paddingY} L ${points[0].x} ${graphHeight - paddingY} Z`
      : '';

  // 3. Habit Adherence Bar Chart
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

  const avgHabitAdherence =
    habitAdherences.length > 0
      ? Math.round(habitAdherences.reduce((acc, h) => acc + h.adherenceRate, 0) / habitAdherences.length)
      : 0;

  // 4. 50/50 Skill Lab Split Calculation
  const { absorptionMins, buildingMins, splitRatio } = useMemo(() => {
    let absorb = 0;
    let build = 0;
    const allTaskList = Object.values(safeAllTasks).flat();
    allTaskList.forEach((t) => {
      const dur = calculateDurationHours(t.startTime, t.endTime) * 60;
      if (t.category === 'study') {
        absorb += dur;
      } else if (t.category === 'deep_work') {
        build += dur;
      }
    });
    const total = absorb + build;
    const ratio = total > 0 ? Math.round((build / total) * 100) : 50;
    return { absorptionMins: Math.round(absorb), buildingMins: Math.round(build), splitRatio: ratio };
  }, [safeAllTasks]);

  const activeProject = useMemo(
    () => DEFAULT_SKILL_PROJECTS.find((p) => p.id === selectedProjectId) || DEFAULT_SKILL_PROJECTS[0],
    [selectedProjectId]
  );

  const activeProjectScore = Math.round(
    (activeProject.demand + activeProject.monetization + activeProject.scalability + activeProject.sustainability) / 4
  );

  const cardSurface = highContrast
    ? 'bg-white dark:bg-black border border-neutral-900 dark:border-neutral-200'
    : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)]';

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[var(--text-primary)] tracking-tight">
            Performance &amp; Habit Analytics
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
            Systematic metrics, 24-hour allocation, skill audit, and 365-day discipline records.
          </p>
        </div>

        {onOpenShareModal && (
          <button
            onClick={() => {
              playHapticClick('thock');
              onOpenShareModal();
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] transition-colors duration-200 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Summary Card</span>
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <TiltCard highContrast={highContrast}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Overall Adherence
              </span>
              <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)]" />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                <AnimatedCounter value={avgHabitAdherence} suffix="%" />
              </span>
              <span className="text-xs font-medium text-[var(--accent-primary)]">
                {avgHabitAdherence >= 80 ? 'Steady Rhythm' : 'In Progress'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-2 tabular-nums">
              Across {safeHabits.length} monthly habits
            </p>
          </div>
        </TiltCard>

        <TiltCard highContrast={highContrast}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Deep Work Hours
              </span>
              <Zap className="w-4 h-4 text-[var(--accent-amber)]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                <AnimatedCounter value={Math.round(categoryHours.deep_work * 10) / 10} decimals={1} suffix="h" />
              </span>
              <span className="text-xs text-[var(--text-muted)]">logged</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-2">High-leverage execution</p>
          </div>
        </TiltCard>

        <TiltCard highContrast={highContrast}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Total Block Hours
              </span>
              <BarChart3 className="w-4 h-4 text-[var(--accent-primary)]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                <AnimatedCounter value={Math.round(totalLoggedHours * 10) / 10} decimals={1} suffix="h" />
              </span>
              <span className="text-xs text-[var(--text-muted)]">total time</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-2">Structured living</p>
          </div>
        </TiltCard>

        <TiltCard highContrast={highContrast}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Active Month
              </span>
              <Calendar className="w-4 h-4 text-[var(--text-muted)]" />
            </div>
            <div className="font-display text-2xl font-medium text-[var(--text-primary)]">
              {new Date(year, monthIndex).toLocaleString('default', { month: 'short', year: 'numeric' })}
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-2 tabular-nums">
              {totalDays} days in cycle
            </p>
          </div>
        </TiltCard>
      </div>

      {/* 365-Day Annual Consistency Heatmap */}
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

      {/* Time Distribution + 30-Day Consistency Trendline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <TiltCard highContrast={highContrast} interactive={false}>
          <div className="p-6 sm:p-7 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <PieIcon className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span>Time Distribution</span>
                </h3>
                <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
                  {Math.round(totalLoggedHours)} hrs
                </span>
              </div>

              <div className="flex items-center justify-center my-5 relative">
                <svg width="176" height="176" viewBox="0 0 42 42" className="transform -rotate-90">
                  <circle
                    cx="21"
                    cy="21"
                    r="15.91549430918954"
                    fill="transparent"
                    stroke="var(--bg-inset)"
                    strokeWidth="5.5"
                  />
                  {donutSlices.map((slice, idx) => (
                    <circle
                      key={idx}
                      cx="21"
                      cy="21"
                      r="15.91549430918954"
                      fill="transparent"
                      stroke={slice.color}
                      strokeWidth="5.5"
                      strokeDasharray={`${slice.strokeDash} ${100 - slice.strokeDash}`}
                      strokeDashoffset={slice.strokeOffset}
                      className="transition-all duration-300 ease-out"
                    />
                  ))}
                </svg>

                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-semibold font-mono tabular-nums text-[var(--text-primary)]">
                    {Math.round(totalLoggedHours)}h
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">Logged</span>
                </div>
              </div>

              <div className="space-y-2.5 mt-4">
                {donutSlices.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-[var(--text-secondary)] capitalize">
                        {item.category.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className="text-[var(--text-muted)]">
                        {Math.round(item.hours * 10) / 10}h
                      </span>
                      <span className="font-semibold text-[var(--text-primary)] w-9 text-right">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TiltCard>

        <div className="lg:col-span-2">
          <TiltCard highContrast={highContrast} interactive={false}>
            <div className="p-6 sm:p-7 flex flex-col justify-between h-full">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span>30-Day Consistency Trendline</span>
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Daily habit completion percentage across the active month
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[var(--accent-primary)] font-semibold">
                    Avg {avgHabitAdherence}%
                  </span>
                </div>

                <div className="w-full overflow-hidden my-3">
                  <svg viewBox={`0 0 ${graphWidth} ${graphHeight}`} className="w-full h-44 overflow-visible">
                    <defs>
                      <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {[0, 25, 50, 75, 100].map((pct) => {
                      const yPos = graphHeight - paddingY - (pct / 100) * usableHeight;
                      return (
                        <g key={pct}>
                          <line
                            x1={paddingX}
                            y1={yPos}
                            x2={graphWidth - paddingX}
                            y2={yPos}
                            stroke="var(--border-hairline)"
                            strokeWidth="1"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={paddingX - 4}
                            y={yPos + 3}
                            textAnchor="end"
                            fill="var(--text-muted)"
                            className="text-[9px] font-mono tabular-nums"
                          >
                            {pct}%
                          </text>
                        </g>
                      );
                    })}

                    {areaPath && <path d={areaPath} fill="url(#curveGradient)" />}

                    {linePath && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke="var(--accent-primary)"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    )}

                    {points.map((p, idx) => (
                      <circle
                        key={idx}
                        cx={p.x}
                        cy={p.y}
                        r="3"
                        fill="var(--accent-primary)"
                        stroke="var(--bg-surface)"
                        strokeWidth="2"
                        className="cursor-pointer"
                      >
                        <title>
                          Day {p.day}: {p.percentage}%
                        </title>
                      </circle>
                    ))}
                  </svg>
                </div>
              </div>

              <div className="flex justify-between items-center text-[11px] font-mono tabular-nums text-[var(--text-muted)] pt-3 border-t border-[var(--border-hairline)]">
                <span>Day 1</span>
                <span>Day {Math.round(totalDays / 2)}</span>
                <span>Day {totalDays}</span>
              </div>
            </div>
          </TiltCard>
        </div>
      </div>

      {/* Deep Planning & Strategy Systems */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 24-Hour Reality Donut */}
        <section className={`rounded-2xl p-6 sm:p-7 hardware-accelerated ${cardSurface}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              24-Hour Reality Allocation
            </h3>
            <span className="text-xs font-mono tabular-nums text-[var(--accent-amber)] font-semibold">
              24h Blueprint
            </span>
          </div>

          <div className="h-44 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={REALITY_DONUT_DATA}
                  innerRadius={48}
                  outerRadius={68}
                  paddingAngle={2}
                  dataKey="hours"
                  stroke="none"
                >
                  {REALITY_DONUT_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="p-2.5 rounded-xl bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs border border-[var(--border-strong)] shadow-xl space-y-0.5">
                          <p className="font-semibold" style={{ color: data.color }}>
                            {data.name}
                          </p>
                          <p className="text-[var(--text-muted)] font-mono tabular-nums">
                            {data.hours} Hours ({Math.round((data.hours / 24) * 100)}%)
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-semibold font-mono tabular-nums text-[var(--accent-amber)]">4h</span>
              <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Golden Block
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[var(--border-hairline)]">
            {REALITY_DONUT_DATA.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-[var(--text-secondary)] truncate">{item.name}</span>
                </div>
                <span className="font-mono tabular-nums font-medium text-[var(--text-primary)] shrink-0">
                  {item.hours}h
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 50/50 Skill Lab Split Bar */}
        <section className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between hardware-accelerated ${cardSurface}`}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                50/50 Skill Lab Split
              </h3>
              <span className="text-xs font-mono tabular-nums text-[var(--accent-primary)] font-semibold">
                {splitRatio}% Build
              </span>
            </div>

            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Balance theory and study against hands-on building to prevent passive learning loops.
            </p>

            <div className="space-y-2 pt-2">
              <div className="flex justify-between text-xs font-mono tabular-nums">
                <span className="text-[var(--accent-amber)] inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Theory: {absorptionMins}m
                </span>
                <span className="text-[var(--accent-primary)] inline-flex items-center gap-1.5">
                  <Hammer className="w-3.5 h-3.5" />
                  Build: {buildingMins}m
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[var(--bg-inset)] overflow-hidden flex">
                <div
                  className="bg-[var(--accent-amber)] h-full transition-all duration-300 ease-out"
                  style={{ width: `${100 - splitRatio}%` }}
                />
                <div
                  className="bg-[var(--accent-primary)] h-full transition-all duration-300 ease-out"
                  style={{ width: `${splitRatio}%` }}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Target Equilibrium</span>
            <span className="font-mono tabular-nums text-[var(--text-secondary)]">50% Study / 50% Build</span>
          </div>
        </section>

        {/* 4-Pillar Skill Audit */}
        <section className={`rounded-2xl p-6 sm:p-7 space-y-4 hardware-accelerated ${cardSurface}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>4-Pillar Skill Audit</span>
            </h3>
            <span className="text-xs font-mono tabular-nums font-semibold text-[var(--accent-primary)]">
              {activeProjectScore}/100
            </span>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {DEFAULT_SKILL_PROJECTS.map((proj) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => {
                  playHapticClick('subtle');
                  setSelectedProjectId(proj.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors duration-200 ${
                  proj.id === selectedProjectId
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] font-semibold'
                    : 'bg-[var(--bg-inset)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {proj.name}
              </button>
            ))}
          </div>

          <div className="space-y-3 pt-1">
            {[
              { label: 'Market Demand', value: activeProject.demand, color: 'bg-[var(--accent-primary)]' },
              { label: 'Monetization Leverage', value: activeProject.monetization, color: 'bg-[var(--accent-amber)]' },
              { label: 'Scalability Potential', value: activeProject.scalability, color: 'bg-[var(--accent-primary)]' },
              { label: 'Sustainability', value: activeProject.sustainability, color: 'bg-[var(--text-secondary)]' },
            ].map((metric) => (
              <div key={metric.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">{metric.label}</span>
                  <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
                    {metric.value}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ease-out ${metric.color}`}
                    style={{ width: `${metric.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Habit Target Adherence Breakdown */}
      <TiltCard highContrast={highContrast} interactive={false}>
        <div className="p-6 sm:p-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Target className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>Habit Target Adherence Breakdown</span>
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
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
                      <span className="font-medium text-[var(--text-primary)]">{habit.name}</span>
                      <span className="text-[11px] text-[var(--text-muted)] capitalize">
                        ({habit.category.replace('_', ' ')})
                      </span>
                    </div>

                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className="text-[var(--text-muted)]">
                        {completed} / {target} days
                      </span>
                      <span
                        className={`font-semibold w-12 text-right ${
                          isGoalMet ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {adherenceRate}%
                      </span>
                    </div>
                  </div>

                  <div className="w-full bg-[var(--bg-inset)] h-2 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: isGoalMet ? 'var(--accent-primary)' : habit.color,
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${adherenceRate}%` }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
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
