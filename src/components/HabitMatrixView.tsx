import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HabitItem, TaskCategory, HabitCompletionState } from '../types';
import { 
  Plus, 
  Flame, 
  Trash2, 
  Check, 
  Share2,
  Anchor,
  Zap,
} from 'lucide-react';
import { getDaysInMonth, getDayOfWeekName } from '../lib/utils';
import { TiltCard } from './motion/TiltCard';
import { playHapticClick } from '../services/soundService';
import { HabitRow } from './HabitRow';

interface HabitMatrixViewProps {
  selectedMonth: string; // "YYYY-MM"
  habits: HabitItem[];
  habitData: { [habitId: string]: { [day: number]: HabitCompletionState } };
  onToggleHabitDay: (habitId: string, day: number) => void;
  onAddHabit: (habit: HabitItem) => void;
  onDeleteHabit: (habitId: string) => void;
  onClearMonthHabits?: () => void;
  highContrast: boolean;
  onOpenShareModal?: () => void;
}

export const HabitMatrixView: React.FC<HabitMatrixViewProps> = ({
  selectedMonth,
  habits = [],
  habitData = {},
  onToggleHabitDay,
  onAddHabit,
  onDeleteHabit,
  onClearMonthHabits,
  highContrast,
  onOpenShareModal
}) => {
  const safeHabits = Array.isArray(habits) ? habits : [];
  const safeHabitData = habitData && typeof habitData === 'object' ? habitData : {};

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [habitName, setHabitName] = useState('');
  const [habitCategory, setHabitCategory] = useState<TaskCategory>('deep_work');
  const [targetDays, setTargetDays] = useState(25);
  const [habitColor, setHabitColor] = useState('#2f6f52');
  const [triggerAnchor, setTriggerAnchor] = useState('');
  const [noZeroBaseline, setNoZeroBaseline] = useState('');

  const [yearStr, monthStr] = (selectedMonth || '2026-08').split('-');
  const year = parseInt(yearStr, 10) || new Date().getFullYear();
  const monthIndex = (parseInt(monthStr, 10) || 1) - 1;
  const totalDays = getDaysInMonth(year, monthIndex);

  const daysArray = Array.from({ length: totalDays }, (_, i) => i + 1);

  const handleCreateHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitName.trim()) return;
    playHapticClick('thock');

    const newHabit: HabitItem = {
      id: `habit-${Date.now()}`,
      name: habitName.trim(),
      category: habitCategory,
      targetDays: Number(targetDays) || 25,
      color: habitColor,
      triggerAnchor: triggerAnchor.trim() || undefined,
      noZeroBaseline: noZeroBaseline.trim() || undefined,
    };

    onAddHabit(newHabit);
    setHabitName('');
    setTriggerAnchor('');
    setNoZeroBaseline('');
    setIsAddModalOpen(false);
  };

  const handleCellClick = useCallback((habitId: string, day: number) => {
    playHapticClick('crisp');
    onToggleHabitDay(habitId, day);
  }, [onToggleHabitDay]);

  const colorOptions = [
    { label: 'Forest Sage', hex: '#2f6f52' },
    { label: 'Soft Sage', hex: '#78b896' },
    { label: 'Warm Amber', hex: '#b87924' },
    { label: 'Olive', hex: '#658354' },
    { label: 'Slate Stone', hex: '#5c6b64' },
    { label: 'Terracotta', hex: '#b45348' },
  ];

  const triggerSuggestions = [
    'After taking a morning shower',
    'After morning coffee & schedule review',
    'Before opening laptop for work',
    'After afternoon Deep Work Block',
    'Before evening wind-down',
  ];

  return (
    <div className="space-y-8">
      {/* Header with Quick Summary & Action */}
      <TiltCard
        tiltIntensity={0}
        highContrast={highContrast}
        interactive={false}
      >
        <div className="p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-3 flex-wrap">
              <h2 className="font-display text-2xl font-medium text-[var(--text-primary)] tracking-tight">
                31-Day Habit Execution Matrix
              </h2>
              <span className="text-xs font-mono tabular-nums text-[var(--accent-primary)] font-semibold">
                {new Date(year, monthIndex).toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
            </div>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Trigger-based habit stacking &amp; No-Zero day streak protection.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {onOpenShareModal && (
              <button
                id="btn-share-habit-matrix"
                type="button"
                onClick={() => { playHapticClick('thock'); onOpenShareModal(); }}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--bg-inset)] hover:border-[var(--border-strong)] text-[var(--text-primary)] border border-[var(--border-hairline)] transition-colors whitespace-nowrap"
                title="Generate shareable progress card"
              >
                <Share2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Share Card</span>
              </button>
            )}

            {safeHabits.length > 0 && onClearMonthHabits && (
              <button
                id="btn-clear-habit-checks"
                type="button"
                onClick={() => { playHapticClick('thock'); setIsClearModalOpen(true); }}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--bg-inset)] hover:text-rose-500 text-[var(--text-secondary)] border border-[var(--border-hairline)] hover:border-rose-500/30 transition-colors whitespace-nowrap"
                title="Clear checkmarks for this month"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Checks</span>
              </button>
            )}

            <button
              id="btn-add-habit-modal"
              type="button"
              onClick={() => { playHapticClick('thock'); setIsAddModalOpen(true); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Habit</span>
            </button>
          </div>
        </div>
      </TiltCard>

      {/* Behavioral Discipline Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs">
        <div className="flex items-center gap-5 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] flex items-center justify-center font-bold text-[10px]">
              <Check className="w-3 h-3 stroke-[3]" />
            </span>
            <span className="text-[var(--text-secondary)] font-medium">
              Full Completion
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-md bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/60 text-[var(--accent-amber)] flex items-center justify-center font-bold text-[10px]">
              <Zap className="w-3 h-3 fill-current" />
            </span>
            <span className="text-[var(--text-secondary)] font-medium">
              No-Zero Baseline
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[var(--accent-amber)] font-medium">
            <Flame className="w-3.5 h-3.5 fill-current" />
            <span>Both protect your streak</span>
          </div>
        </div>

        <div className="text-[11px] text-[var(--text-muted)] font-mono">
          Tap: Unchecked ➔ Full ➔ No-Zero ➔ Reset
        </div>
      </div>

      {/* Interactive 31-Day Matrix Grid Table */}
      <div className={`rounded-2xl border overflow-hidden transition-colors duration-200 ${
        highContrast 
          ? 'bg-white dark:bg-black border-neutral-900 dark:border-neutral-200' 
          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
      }`}>
        <div className="overflow-x-auto w-full matrix-scrollbar touch-scroll touch-pan-xy pb-2">
          <table className="w-full text-left border-collapse min-w-[1020px]">
            <thead>
              <tr className="bg-[var(--bg-inset)] border-b border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-secondary)]">
                <th className="py-3.5 px-4 sticky left-0 z-30 bg-[var(--bg-inset)] min-w-[240px] max-w-[260px] border-r border-[var(--border-hairline)]">
                  Habit &amp; Stacking Anchor
                </th>

                {daysArray.map((day) => {
                  const dayDate = new Date(year, monthIndex, day);
                  const isWeekend = dayDate.getDay() === 0 || dayDate.getDay() === 6;
                  const isToday = new Date().getDate() === day && new Date().getMonth() === monthIndex;

                  return (
                    <th
                      key={day}
                      className={`p-1.5 text-center min-w-[32px] border-r border-[var(--border-hairline)] select-none ${
                        isToday
                          ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-bold'
                          : isWeekend
                          ? 'opacity-80 text-[var(--text-muted)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <div className="text-[9px] font-semibold">
                        {getDayOfWeekName(dayDate).slice(0, 2)}
                      </div>
                      <div className="text-xs font-mono tabular-nums">{day}</div>
                    </th>
                  );
                })}

                <th className="py-3.5 px-3 text-center min-w-[75px] bg-[var(--bg-inset)] text-[var(--text-secondary)]">
                  Total
                </th>
                <th className="py-3.5 px-3 text-center min-w-[80px] bg-[var(--bg-inset)] text-[var(--text-secondary)]">
                  Goal %
                </th>
                <th className="py-3.5 px-3 text-center min-w-[70px] bg-[var(--bg-inset)] text-[var(--text-secondary)]">
                  Streak
                </th>
                <th className="py-3.5 px-2 text-center w-10 bg-[var(--bg-inset)]"></th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[var(--border-hairline)] text-sm">
              {safeHabits.map((habit) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  habitDaysData={safeHabitData[habit.id] || {}}
                  daysArray={daysArray}
                  monthIndex={monthIndex}
                  year={year}
                  totalDays={totalDays}
                  onCellClick={handleCellClick}
                  onDeleteHabit={onDeleteHabit}
                />
              ))}

              {safeHabits.length === 0 && (
                <tr>
                  <td colSpan={totalDays + 5} className="py-12 text-center text-[var(--text-muted)] text-xs">
                    No habits defined yet. Click "Add Habit" to build your discipline ledger.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Habit Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="modal-content bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center border border-[var(--accent-primary)]/25">
                    <Anchor className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-medium text-[var(--text-primary)]">
                      Add Habit Protocol
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Configure trigger stacking &amp; No-Zero fallback
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-sm font-semibold p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateHabit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Habit Action Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Do 20 Pushups & 20 Squats"
                    value={habitName}
                    onChange={(e) => setHabitName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm focus:outline-hidden focus:border-[var(--accent-primary)]"
                  />
                </div>

                {/* System 1: Trigger Anchor */}
                <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-1.5">
                      <Anchor className="w-3.5 h-3.5" />
                      Trigger Anchor (Habit Stacking)
                    </label>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Behavioral Cue
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Trigger: [After morning shower] ➔ Action: [{habitName || 'Do 20 Pushups & 20 Squats'}]
                  </p>
                  <input
                    type="text"
                    placeholder="e.g. After taking a morning shower"
                    value={triggerAnchor}
                    onChange={(e) => setTriggerAnchor(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs focus:outline-hidden focus:border-[var(--accent-primary)]"
                  />

                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="text-[10px] text-[var(--text-muted)]">Quick Anchors:</span>
                    {triggerSuggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => setTriggerAnchor(sug)}
                        className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] text-[10px] text-[var(--text-secondary)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] transition-colors"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>

                {/* System 2: No-Zero Baseline */}
                <div className="p-4 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/25 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[var(--accent-amber)] flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" />
                      No-Zero Micro-Action (Optional)
                    </label>
                    <span className="text-[11px] text-[var(--accent-amber)]">
                      Streak Protection
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Minimum baseline for busy days (e.g., 5 mins instead of 45 mins). Protects your active streak.
                  </p>
                  <input
                    type="text"
                    placeholder="e.g. 5 pushups & 5 squats (5 mins)"
                    value={noZeroBaseline}
                    onChange={(e) => setNoZeroBaseline(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] text-xs focus:outline-hidden focus:border-[var(--accent-amber)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      Category
                    </label>
                    <select
                      value={habitCategory}
                      onChange={(e) => setHabitCategory(e.target.value as TaskCategory)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-xs focus:outline-hidden focus:border-[var(--accent-primary)]"
                    >
                      <option value="deep_work">Deep Work</option>
                      <option value="study">Study / Skill</option>
                      <option value="health">Health &amp; Fitness</option>
                      <option value="admin">Admin / Discipline</option>
                      <option value="leisure">Mindfulness / Recovery</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                      Monthly Target Days
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={totalDays}
                      required
                      value={targetDays}
                      onChange={(e) => setTargetDays(parseInt(e.target.value, 10))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-xs font-mono tabular-nums focus:outline-hidden focus:border-[var(--accent-primary)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    Accent Color
                  </label>
                  <div className="flex items-center gap-2.5 pt-1">
                    {colorOptions.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setHabitColor(c.hex)}
                        className={`w-7 h-7 rounded-full transition-transform ${
                          habitColor === c.hex ? 'scale-125 ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]' : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] rounded-xl transition-colors"
                  >
                    Save Habit Protocol
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Clear Month Habit Checks Confirmation Modal */}
        {isClearModalOpen && (
          <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="modal-content bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl"
            >
              <h4 className="font-display text-base font-medium text-[var(--text-primary)] flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-[var(--accent-amber)]" />
                Clear Habit Checks?
              </h4>
              <p className="text-xs text-[var(--text-secondary)]">
                This will uncheck all habit checkboxes for <strong className="text-[var(--text-primary)]">{new Date(year, monthIndex).toLocaleString('default', { month: 'long', year: 'numeric' })}</strong>. Your habit definitions will remain intact.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsClearModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onClearMonthHabits) onClearMonthHabits();
                    setIsClearModalOpen(false);
                  }}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:bg-[var(--accent-primary-hover)]"
                >
                  Clear Checks
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
