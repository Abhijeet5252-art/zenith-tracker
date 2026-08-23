import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HabitItem, TaskCategory } from '../types';
import { 
  Plus, 
  Flame, 
  Trash2, 
  Trophy, 
  Check, 
  Sparkles,
  Award,
  Share2
} from 'lucide-react';
import { getDaysInMonth, getDayOfWeekName } from '../lib/utils';
import { CATEGORY_COLORS } from '../data';
import confetti from 'canvas-confetti';
import { TiltCard } from './motion/TiltCard';
import { AnimatedCounter } from './motion/AnimatedCounter';
import { playHapticClick } from '../services/soundService';

interface HabitMatrixViewProps {
  selectedMonth: string; // "YYYY-MM"
  habits: HabitItem[];
  habitData: { [habitId: string]: { [day: number]: boolean } };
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
  const [habitColor, setHabitColor] = useState('#6366f1');

  const [yearStr, monthStr] = (selectedMonth || '2026-08').split('-');
  const year = parseInt(yearStr, 10) || new Date().getFullYear();
  const monthIndex = (parseInt(monthStr, 10) || 1) - 1; // 0-based
  const totalDays = getDaysInMonth(year, monthIndex);

  const daysArray = Array.from({ length: totalDays }, (_, i) => i + 1);

  // Helper to calculate habit metrics
  const getHabitStats = (habitId: string, target: number) => {
    const daysObj = safeHabitData[habitId] || {};
    let completedCount = 0;
    
    // Count total completed
    for (let d = 1; d <= totalDays; d++) {
      if (daysObj[d]) completedCount++;
    }

    // Calculate current streak
    let streak = 0;
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === monthIndex;
    const currentDay = isCurrentMonth ? today.getDate() : totalDays;

    for (let d = currentDay; d >= 1; d--) {
      if (daysObj[d]) {
        streak++;
      } else {
        if (d === currentDay && !daysObj[d]) {
          continue;
        }
        break;
      }
    }

    const achievementPct = target > 0 ? Math.min(100, Math.round((completedCount / target) * 100)) : 0;

    return {
      completedCount,
      streak,
      achievementPct
    };
  };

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
    };

    onAddHabit(newHabit);
    setHabitName('');
    setIsAddModalOpen(false);
  };

  const handleCellClick = (habitId: string, day: number) => {
    playHapticClick('crisp');
    onToggleHabitDay(habitId, day);
    
    // Check if toggling on triggers a milestone celebration
    const isCurrentlyChecked = !!safeHabitData[habitId]?.[day];
    if (!isCurrentlyChecked) {
      const stats = getHabitStats(habitId, safeHabits.find(h => h.id === habitId)?.targetDays || 25);
      if (stats.completedCount + 1 === (safeHabits.find(h => h.id === habitId)?.targetDays || 25)) {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.7 } });
      }
    }
  };

  const colorOptions = [
    { label: 'Indigo', hex: '#6366f1' },
    { label: 'Cyan', hex: '#06b6d4' },
    { label: 'Emerald', hex: '#10b981' },
    { label: 'Amber', hex: '#f59e0b' },
    { label: 'Violet', hex: '#8b5cf6' },
    { label: 'Rose', hex: '#f43f5e' },
  ];

  return (
    <div className="space-y-6">
      {/* Header with Quick Summary & Action */}
      <TiltCard
        tiltIntensity={6}
        highContrast={highContrast}
        interactive={false}
      >
        <div className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                31-Day Habit Execution Matrix
              </h2>
              <span className="px-3 py-0.5 text-xs font-semibold bg-cyan-100 dark:bg-cyan-950/80 text-cyan-700 dark:text-cyan-300 rounded-full border border-cyan-200/60 dark:border-cyan-800/60 shadow-xs">
                {new Date(year, monthIndex).toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Build unshakeable consistency. Check off habits daily to build compounding streaks.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {onOpenShareModal && (
              <motion.button
                id="btn-share-habit-matrix"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => { playHapticClick('thock'); onOpenShareModal(); }}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 shadow-md transition-all whitespace-nowrap"
                title="Generate shareable progress card for social media"
              >
                <Share2 className="w-4 h-4 text-cyan-400" />
                <span>Share Card</span>
              </motion.button>
            )}

            {safeHabits.length > 0 && onClearMonthHabits && (
              <motion.button
                id="btn-clear-habit-checks"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => { playHapticClick('thock'); setIsClearModalOpen(true); }}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-red-50 dark:bg-slate-800/80 dark:hover:bg-red-950/40 text-slate-700 hover:text-red-600 dark:text-slate-300 dark:hover:text-red-400 border border-slate-300/80 hover:border-red-200 dark:border-slate-700 dark:hover:border-red-900/50 transition-colors shadow-xs whitespace-nowrap"
                title="Clear checkmarks for this month (Habits definitions preserved)"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Checks</span>
              </motion.button>
            )}

            <motion.button
              id="btn-add-habit-modal"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { playHapticClick('thock'); setIsAddModalOpen(true); }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 text-white shadow-md shadow-cyan-500/20 transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Custom Habit</span>
            </motion.button>
          </div>
        </div>
      </TiltCard>

      {/* Interactive 31-Day Matrix Grid Table */}
      <div className={`rounded-3xl border overflow-hidden transition-all duration-300 ${
        highContrast 
          ? 'bg-white dark:bg-black border-slate-400 dark:border-slate-600' 
          : 'bg-white dark:bg-[#0b1329] border-slate-200/90 dark:border-slate-800/90 shadow-xl'
      }`}>
        <div className="overflow-x-auto w-full matrix-scrollbar touch-scroll pb-2">
          <table className="w-full text-left border-collapse min-w-[980px]">
            {/* Table Header: Sticky Habit column + 31 Days + Stats */}
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                <th className="py-3.5 px-4 sticky left-0 z-30 bg-slate-100 dark:bg-[#080e1e] min-w-[220px] max-w-[220px] shadow-[2px_0_5px_rgba(0,0,0,0.06)] dark:shadow-[2px_0_8px_rgba(0,0,0,0.4)] border-r border-slate-200 dark:border-slate-800">
                  Habit Discipline
                </th>

                {daysArray.map((day) => {
                  const dayOfWeek = getDayOfWeekName(year, monthIndex, day);
                  const isWeekend = dayOfWeek === 'Sat' || dayOfWeek === 'Sun';
                  const isToday = new Date().getDate() === day && new Date().getMonth() === monthIndex;

                  return (
                    <th
                      key={day}
                      className={`text-center p-1.5 min-w-[28px] max-w-[32px] border-r border-slate-200/60 dark:border-slate-800/60 ${
                        isToday 
                          ? 'bg-cyan-500 text-white font-bold rounded-t-md shadow-xs' 
                          : isWeekend 
                          ? 'bg-slate-100/70 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300' 
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="text-[10px] uppercase font-semibold text-slate-600 dark:text-slate-300">
                        {dayOfWeek[0]}
                      </div>
                      <div className="text-xs font-mono">{day}</div>
                    </th>
                  );
                })}

                <th className="py-3.5 px-3 text-center min-w-[70px] bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                  Total
                </th>
                <th className="py-3.5 px-3 text-center min-w-[80px] bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                  Goal %
                </th>
                <th className="py-3.5 px-3 text-center min-w-[70px] bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                  Streak
                </th>
                <th className="py-3.5 px-2 text-center w-10 bg-slate-50 dark:bg-slate-900"></th>
              </tr>
            </thead>

            {/* Table Body: Rows for each Habit */}
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
              {safeHabits.map((habit) => {
                const stats = getHabitStats(habit.id, habit.targetDays);
                const isGoalReached = stats.completedCount >= habit.targetDays;

                return (
                  <tr key={habit.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Sticky Habit Name & Category */}
                    <td className="py-3.5 px-4 sticky left-0 z-20 bg-white dark:bg-[#0b1329] border-r border-slate-200 dark:border-slate-800 shadow-[2px_0_5px_rgba(0,0,0,0.06)] dark:shadow-[2px_0_8px_rgba(0,0,0,0.4)] min-w-[220px] max-w-[220px]">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ring-2 ring-white/20"
                          style={{ backgroundColor: habit.color }}
                        />
                        <div className="truncate max-w-[170px]">
                          <span className="font-semibold text-slate-900 dark:text-white block truncate text-xs sm:text-sm">
                            {habit.name}
                          </span>
                          <span className="text-[10px] text-slate-600 dark:text-slate-300 capitalize font-medium">
                            Target: {habit.targetDays}d • {habit.category.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* 31 Interactive Matrix Cells with Spring Micro-Animations */}
                    {daysArray.map((day) => {
                      const isChecked = !!safeHabitData[habit.id]?.[day];
                      const isToday = new Date().getDate() === day && new Date().getMonth() === monthIndex;

                      return (
                        <td
                          key={day}
                          onClick={() => handleCellClick(habit.id, day)}
                          className={`p-1 text-center cursor-pointer transition-colors border-r border-slate-100 dark:border-slate-800/40 select-none ${
                            isToday ? 'bg-cyan-500/10 dark:bg-cyan-500/15' : ''
                          }`}
                        >
                          <motion.button
                            type="button"
                            whileHover={{ scale: 1.25 }}
                            whileTap={{ scale: 0.8 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                            className={`w-6 h-6 mx-auto rounded-lg flex items-center justify-center transition-all hardware-accelerated ${
                              isChecked
                                ? 'text-white font-bold text-xs shadow-md ring-1 ring-white/30'
                                : 'bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700/80 scale-90'
                            }`}
                            style={{
                              backgroundColor: isChecked ? habit.color : undefined,
                              boxShadow: isChecked ? `0 0 12px ${habit.color}80` : undefined,
                            }}
                          >
                            <AnimatePresence mode="wait">
                              {isChecked && (
                                <motion.div
                                  key="check-icon"
                                  initial={{ scale: 0, rotate: -45, opacity: 0 }}
                                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                                  exit={{ scale: 0, rotate: 45, opacity: 0 }}
                                  transition={{ type: 'spring', stiffness: 600, damping: 22 }}
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.button>
                        </td>
                      );
                    })}

                    {/* Total Completed */}
                    <td className="py-3.5 px-3 text-center font-mono font-bold text-xs text-slate-800 dark:text-slate-200">
                      {stats.completedCount} / {habit.targetDays}
                    </td>

                    {/* Goal Percentage Progress */}
                    <td className="py-3.5 px-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span className={`font-mono text-xs font-bold ${
                          isGoalReached ? 'text-emerald-500 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'
                        }`}>
                          {stats.achievementPct}%
                        </span>
                        <div className="w-12 bg-slate-200/80 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${stats.achievementPct}%`,
                              backgroundColor: isGoalReached ? '#10b981' : habit.color,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Current Streak */}
                    <td className="py-3.5 px-3 text-center">
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-300 border border-orange-200 dark:border-orange-900/60 font-mono text-xs font-bold shadow-2xs">
                        <Flame className="w-3 h-3 fill-orange-500" />
                        <span>{stats.streak}d</span>
                      </div>
                    </td>

                    {/* Actions: Delete */}
                    <td className="py-3.5 px-2 text-center">
                      <button
                        onClick={() => { playHapticClick('crisp'); onDeleteHabit(habit.id); }}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors"
                        title="Delete Habit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {safeHabits.length === 0 && (
                <tr>
                  <td colSpan={totalDays + 5} className="py-12 text-center text-slate-400 text-xs">
                    No habits defined yet. Click "Add Custom Habit" to build your protocol.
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Add Habit Protocol
                </h3>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-semibold p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCreateHabit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">
                    Habit Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 5:30 AM Wake Up & Sunlight"
                    value={habitName}
                    onChange={(e) => setHabitName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={habitCategory}
                    onChange={(e) => setHabitCategory(e.target.value as TaskCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                  >
                    <option value="deep_work">Deep Work</option>
                    <option value="study">Study / Skill</option>
                    <option value="health">Health & Fitness</option>
                    <option value="admin">Admin / Discipline</option>
                    <option value="leisure">Mindfulness / Recovery</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">
                    Monthly Target Days (Goal)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={totalDays}
                    required
                    value={targetDays}
                    onChange={(e) => setTargetDays(parseInt(e.target.value, 10))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-700 dark:text-slate-300 mb-1">
                    Accent Color
                  </label>
                  <div className="flex items-center gap-2 pt-1">
                    {colorOptions.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setHabitColor(c.hex)}
                        className={`w-7 h-7 rounded-full transition-transform ${
                          habitColor === c.hex ? 'scale-125 ring-2 ring-cyan-500 ring-offset-2' : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-600 text-white rounded-xl shadow-md shadow-cyan-500/20"
                  >
                    Save Habit
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Clear Month Habit Checks Confirmation Modal */}
        {isClearModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl"
            >
              <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-sky-500" />
                Clear Habit Checks?
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                This will uncheck all habit checkboxes for <strong className="text-slate-900 dark:text-white">{new Date(year, monthIndex).toLocaleString('default', { month: 'long', year: 'numeric' })}</strong>. <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">Your habit definitions will remain intact.</strong>
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsClearModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onClearMonthHabits) onClearMonthHabits();
                    setIsClearModalOpen(false);
                  }}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 shadow-sm"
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
