import React, { memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HabitItem, HabitCompletionState } from '../types';
import { 
  Flame, 
  Trash2, 
  Check, 
  Zap, 
  Anchor, 
} from 'lucide-react';
import { playHapticClick } from '../services/soundService';

// 1. High-Performance Memoized Day Cell with No-Zero Fallback Checkbox
export interface HabitDayCellProps {
  habitId: string;
  day: number;
  cellState: HabitCompletionState | undefined;
  isToday: boolean;
  color: string;
  noZeroBaseline?: string;
  onCellClick: (habitId: string, day: number) => void;
}

export const HabitDayCell = memo<HabitDayCellProps>(({
  habitId,
  day,
  cellState,
  isToday,
  color,
  noZeroBaseline,
  onCellClick,
}) => {
  const isFull = cellState === true || cellState === 'full';
  const isNoZero = cellState === 'no_zero';

  return (
    <td
      onClick={() => onCellClick(habitId, day)}
      title={
        isFull
          ? `Day ${day}: Full Protocol Completed — Click for No-Zero fallback`
          : isNoZero
          ? `Day ${day}: No-Zero Micro-Action Completed (${noZeroBaseline || 'Minimum Baseline'}) — Streak Protected — Click to uncheck`
          : `Day ${day}: Unchecked — Click to complete`
      }
      className={`p-1 text-center cursor-pointer transition-colors border-r border-[var(--border-hairline)] select-none ${
        isToday ? 'bg-[var(--accent-primary-soft)]' : ''
      }`}
    >
      <motion.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className={`w-6 h-6 mx-auto rounded-lg flex items-center justify-center transition-colors duration-200 hardware-accelerated relative ${
          isFull
            ? 'text-[var(--accent-primary-fg)] font-bold text-xs'
            : isNoZero
            ? 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] font-bold text-xs border border-[var(--accent-amber)]/60'
            : 'bg-[var(--bg-inset)] hover:border hover:border-[var(--border-strong)]'
        }`}
        style={{
          backgroundColor: isFull ? (color || 'var(--accent-primary)') : undefined,
          color: isFull ? '#fcfbf8' : undefined,
        }}
      >
        <AnimatePresence mode="wait">
          {isFull && (
            <motion.div
              key="full-check"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </motion.div>
          )}

          {isNoZero && (
            <motion.div
              key="no-zero-check"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center justify-center"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </td>
  );
});
HabitDayCell.displayName = 'HabitDayCell';

// 2. High-Performance Memoized Habit Row
export interface HabitRowProps {
  habit: HabitItem;
  habitDaysData: { [day: number]: HabitCompletionState };
  daysArray: number[];
  monthIndex: number;
  year: number;
  totalDays: number;
  onCellClick: (habitId: string, day: number) => void;
  onDeleteHabit: (habitId: string) => void;
}

export const HabitRow = memo<HabitRowProps>(({
  habit,
  habitDaysData = {},
  daysArray,
  monthIndex,
  year,
  totalDays,
  onCellClick,
  onDeleteHabit,
}) => {
  let fullCount = 0;
  let noZeroCount = 0;

  for (let d = 1; d <= totalDays; d++) {
    const val = habitDaysData[d];
    if (val === true || val === 'full') {
      fullCount++;
    } else if (val === 'no_zero') {
      noZeroCount++;
    }
  }

  const effectiveCompletedCount = fullCount + noZeroCount;

  // Calculate current streak — BOTH Full and No-Zero preserve the streak flame
  let streak = 0;
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIndex;
  const currentDay = isCurrentMonth ? today.getDate() : totalDays;

  for (let d = currentDay; d >= 1; d--) {
    const val = habitDaysData[d];
    const isDayActive = val === true || val === 'full' || val === 'no_zero';
    if (isDayActive) {
      streak++;
    } else {
      if (d === currentDay && !isDayActive) {
        continue;
      }
      break;
    }
  }

  const achievementPct = habit.targetDays > 0 
    ? Math.min(100, Math.round((effectiveCompletedCount / habit.targetDays) * 100)) 
    : 0;
  const isGoalReached = effectiveCompletedCount >= habit.targetDays;

  return (
    <tr className="hover:bg-[var(--bg-inset)]/60 transition-colors">
      {/* Sticky Habit Name, Category, Trigger Anchor & No-Zero Baseline */}
      <td className="py-3.5 px-4 sticky left-0 z-20 bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] min-w-[240px] max-w-[260px]">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5">
            <div
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: habit.color }}
            />
            <div className="truncate max-w-[200px]">
              <span className="font-semibold text-[var(--text-primary)] block truncate text-xs sm:text-sm">
                {habit.name}
              </span>
              <span className="text-[11px] text-[var(--text-muted)] capitalize font-mono tabular-nums">
                Target {habit.targetDays}d · {habit.category.replace('_', ' ')}
              </span>
            </div>
          </div>

          {habit.triggerAnchor && (
            <div 
              title={`Habit Stacking Anchor: ${habit.triggerAnchor}`}
              className="inline-flex items-center gap-1.5 text-[11px] text-[var(--accent-primary)] font-medium truncate max-w-[230px]"
            >
              <Anchor className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {habit.triggerAnchor}
              </span>
            </div>
          )}

          {habit.noZeroBaseline && (
            <div 
              title={`No-Zero Micro Baseline: ${habit.noZeroBaseline}`}
              className="inline-flex items-center gap-1.5 text-[11px] text-[var(--accent-amber)] font-medium truncate max-w-[230px]"
            >
              <Zap className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {habit.noZeroBaseline}
              </span>
            </div>
          )}
        </div>
      </td>

      {/* 31 Interactive Memoized Matrix Cells */}
      {daysArray.map((day) => {
        const cellState = habitDaysData[day];
        const isToday = today.getDate() === day && today.getMonth() === monthIndex;

        return (
          <HabitDayCell
            key={day}
            habitId={habit.id}
            day={day}
            cellState={cellState}
            isToday={isToday}
            color={habit.color}
            noZeroBaseline={habit.noZeroBaseline}
            onCellClick={onCellClick}
          />
        );
      })}

      {/* Total Completed (Full + Micro) */}
      <td className="py-3.5 px-3 text-center font-mono tabular-nums font-semibold text-xs text-[var(--text-primary)]">
        <div className="flex flex-col items-center">
          <span>{effectiveCompletedCount} / {habit.targetDays}</span>
          {noZeroCount > 0 && (
            <span className="text-[10px] font-normal text-[var(--accent-amber)]">
              {fullCount} full + {noZeroCount} min
            </span>
          )}
        </div>
      </td>

      {/* Goal Percentage Progress */}
      <td className="py-3.5 px-3 text-center">
        <div className="flex flex-col items-center gap-1">
          <span className={`font-mono tabular-nums text-xs font-semibold ${
            isGoalReached ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
          }`}>
            {achievementPct}%
          </span>
          <div className="w-12 bg-[var(--bg-inset)] h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${achievementPct}%`,
                backgroundColor: isGoalReached ? 'var(--accent-primary)' : habit.color,
              }}
            />
          </div>
        </div>
      </td>

      {/* Current Streak with Flame Protection */}
      <td className="py-3.5 px-3 text-center">
        <div 
          title="Streak Flame protected by Full and No-Zero completions"
          className="inline-flex items-center gap-1 font-mono tabular-nums text-xs font-semibold text-[var(--accent-amber)]"
        >
          <Flame className="w-3.5 h-3.5 fill-current" />
          <span>{streak}d</span>
        </div>
      </td>

      {/* Actions: Delete */}
      <td className="py-3.5 px-2 text-center">
        <button
          onClick={() => { playHapticClick('crisp'); onDeleteHabit(habit.id); }}
          className="p-1.5 text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
          title="Delete Habit"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </td>
    </tr>
  );
});
HabitRow.displayName = 'HabitRow';
