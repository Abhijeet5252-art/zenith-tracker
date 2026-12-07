import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, 
  Check, 
  Plus, 
  Clock, 
  Coffee, 
  Play, 
  Pause, 
  RotateCcw, 
  Sparkles, 
  CheckCircle2, 
  X,
  Flame,
  ArrowRight
} from 'lucide-react';
import { playHapticClick } from '../services/soundService';
import { formatSeconds } from '../lib/utils';
import { FocusModeType } from '../types';

interface MomentumTask {
  id: string;
  title: string;
  completed: boolean;
}

interface MomentumFlowModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectNextMode?: (mode: FocusModeType, durationMins: number) => void;
}

const INITIAL_MOMENTUM_TASKS: MomentumTask[] = [
  { id: 'm1', title: 'Clear email inbox & urgent Slack/messages (Inbox Zero)', completed: false },
  { id: 'm2', title: 'Log key code decisions & git commit workspace changes', completed: false },
  { id: 'm3', title: 'Hydrate with cold water & 2-min posture / neck stretch', completed: false },
  { id: 'm4', title: 'Tidy up physical workspace & clear visual distractions', completed: false },
  { id: 'm5', title: 'Define single high-priority goal for the next focus sprint', completed: false },
];

export const MomentumFlowModal: React.FC<MomentumFlowModalProps> = ({
  isOpen,
  onClose,
  onSelectNextMode,
}) => {
  const [tasks, setTasks] = useState<MomentumTask[]>(INITIAL_MOMENTUM_TASKS);
  const [newTaskInput, setNewTaskInput] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(15 * 60); // 15 mins
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // Timer countdown
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isOpen && isTimerRunning) {
      interval = setInterval(() => {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isOpen, isTimerRunning]);

  if (!isOpen) return null;

  const handleToggleTask = (id: string) => {
    playHapticClick('crisp');
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskInput.trim()) return;
    playHapticClick('thock');
    const newTask: MomentumTask = {
      id: `m_${Date.now()}`,
      title: newTaskInput.trim(),
      completed: false,
    };
    setTasks((prev) => [...prev, newTask]);
    setNewTaskInput('');
  };

  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const handleTransition = (mode: FocusModeType, mins: number) => {
    playHapticClick('thock');
    onClose();
    if (onSelectNextMode) {
      onSelectNextMode(mode, mins);
    }
  };

  return (
    <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="modal-content bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl w-full max-w-xl p-5 sm:p-7 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto relative"
      >
        {/* Header with 15-Min Momentum Flow Banner */}
        <div className="flex items-start justify-between border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/30 text-[var(--accent-amber)] flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-display font-semibold text-[var(--text-primary)] tracking-tight">
                  15-Min Momentum Flow
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/30">
                  Batching Drawer
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Knock out quick recurring micro-chores before transitioning into rest mode.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 15-Minute Momentum Countdown bar */}
        <div className="p-4 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/25 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-[var(--accent-amber)]" />
            <div>
              <span className="text-xs text-[var(--text-secondary)] block font-medium">
                Flow Buffer Timer
              </span>
              <span className="text-xl font-semibold font-mono tabular-nums text-[var(--text-primary)] tracking-tight">
                {formatSeconds(remainingSeconds)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => { playHapticClick('thock'); setIsTimerRunning(!isTimerRunning); }}
              className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-amber)] hover:opacity-90 text-[#0d0f0e] font-bold text-xs flex items-center gap-1.5 transition-opacity"
            >
              {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isTimerRunning ? 'Pause' : 'Start 15m'}</span>
            </button>
            <button
              onClick={() => { playHapticClick('crisp'); setIsTimerRunning(false); setRemainingSeconds(15 * 60); }}
              className="p-1.5 rounded-xl bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
              title="Reset timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
              Micro-Tasks Completed: <span className="tabular-nums">{completedCount} / {tasks.length}</span>
            </span>
            <span className="font-mono font-bold tabular-nums text-[var(--accent-amber)]">
              {progressPct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--bg-inset)] overflow-hidden">
            <motion.div
              className="h-full bg-[var(--accent-amber)] rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>

        {/* Mini Checklist */}
        <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
          {tasks.map((task) => (
            <motion.div
              key={task.id}
              whileTap={{ scale: 0.99 }}
              onClick={() => handleToggleTask(task.id)}
              className={`flex items-center justify-between p-3 rounded-xl border transition-colors cursor-pointer select-none ${
                task.completed
                  ? 'bg-[var(--accent-amber-soft)] border-[var(--accent-amber)]/35'
                  : 'bg-[var(--bg-inset)]/70 border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-5 h-5 rounded-lg flex items-center justify-center transition-colors ${
                    task.completed
                      ? 'bg-[var(--accent-amber)] text-[#0d0f0e] font-bold'
                      : 'border-2 border-[var(--border-strong)] bg-transparent'
                  }`}
                >
                  {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
                <span
                  className={`text-xs font-medium ${
                    task.completed
                      ? 'line-through text-[var(--text-muted)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {task.title}
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Add Custom Micro-Task form */}
        <form onSubmit={handleAddTask} className="flex gap-2">
          <input
            type="text"
            placeholder="Add custom batch chore (e.g. Clean downloads folder)..."
            value={newTaskInput}
            onChange={(e) => setNewTaskInput(e.target.value)}
            className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-xs focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-amber)]/40"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-bold hover:border-[var(--accent-primary)]/50 transition-colors flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {/* Transition actions */}
        <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl transition-colors"
          >
            Dismiss Drawer
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap justify-end">
            <button
              onClick={() => handleTransition('short_break', 5)}
              className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 text-[var(--accent-primary)] text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>5m Rest Break</span>
            </button>

            <button
              onClick={() => handleTransition('pomodoro', 25)}
              className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <span>Start Next 25m Focus</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
