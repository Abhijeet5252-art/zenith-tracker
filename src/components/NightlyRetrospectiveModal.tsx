import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Moon, 
  Sparkles, 
  X, 
  Check, 
  Flame, 
  Brain, 
  AlertTriangle, 
  ListOrdered, 
  History, 
  ChevronDown, 
  ChevronUp,
  Save,
  Trophy
} from 'lucide-react';
import { playCompletionChime, playHapticClick } from '../services/soundService';
import { NightlyRetrospective } from '../types';

interface NightlyRetrospectiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDate: string;
  onSaveRetrospective: (retro: NightlyRetrospective) => void;
  existingRetro?: NightlyRetrospective;
  allRetros?: { [dateStr: string]: NightlyRetrospective };
}

export const NightlyRetrospectiveModal: React.FC<NightlyRetrospectiveModalProps> = ({
  isOpen,
  onClose,
  currentDate,
  onSaveRetrospective,
  existingRetro,
  allRetros = {},
}) => {
  const [learned, setLearned] = useState(existingRetro?.learned || '');
  const [leaked, setLeaked] = useState(existingRetro?.leaked || '');
  const [task1, setTask1] = useState(existingRetro?.tomorrowTasks?.[0] || '');
  const [task2, setTask2] = useState(existingRetro?.tomorrowTasks?.[1] || '');
  const [task3, setTask3] = useState(existingRetro?.tomorrowTasks?.[2] || '');
  const [showHistory, setShowHistory] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!learned.trim() && !task1.trim()) return;

    playCompletionChime();

    const tomorrowTasks = [task1, task2, task3].map((t) => t.trim()).filter(Boolean);

    const retro: NightlyRetrospective = {
      date: currentDate,
      learned: learned.trim(),
      leaked: leaked.trim(),
      tomorrowTasks,
      completedAt: new Date().toISOString(),
    };

    onSaveRetrospective(retro);
    onClose();
  };

  const retroHistoryList = Object.values(allRetros).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl w-full max-w-xl p-5 sm:p-7 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto relative"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-display font-semibold text-[var(--text-primary)] tracking-tight">
                  Nightly 3-Question Retrospective
                </h3>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Close the loop on today's execution and lock in tomorrow's Rule of 3.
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Question 1 */}
          <div className="space-y-1.5 p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
            <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Brain className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>1. What high-leverage concept or skill did I learn today?</span>
            </label>
            <textarea
              rows={2}
              value={learned}
              onChange={(e) => setLearned(e.target.value)}
              placeholder="e.g. Mastered React 19 server actions and refactored auth pipeline..."
              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
            />
          </div>

          {/* Question 2 */}
          <div className="space-y-1.5 p-3.5 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/25">
            <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--accent-amber)] shrink-0" />
              <span>2. Where did I leak time, focus, or energy today?</span>
            </label>
            <textarea
              rows={2}
              value={leaked}
              onChange={(e) => setLeaked(e.target.value)}
              placeholder="e.g. Checked phone notifications during 2pm deep work block..."
              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-amber)]/40"
            />
          </div>

          {/* Question 3 */}
          <div className="space-y-2 p-3.5 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25">
            <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              <span>3. What are tomorrow's 3 non-negotiable tasks? (Rule of 3)</span>
            </label>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] font-mono tabular-nums font-bold text-[11px] flex items-center justify-center shrink-0">
                  1
                </span>
                <input
                  type="text"
                  value={task1}
                  onChange={(e) => setTask1(e.target.value)}
                  placeholder="Primary critical task (e.g. Ship v1.2 API endpoints)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)]/80 text-[var(--accent-primary-fg)] font-mono tabular-nums font-bold text-[11px] flex items-center justify-center shrink-0">
                  2
                </span>
                <input
                  type="text"
                  value={task2}
                  onChange={(e) => setTask2(e.target.value)}
                  placeholder="Secondary core task (e.g. Complete 5km sprint workout)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)]/60 text-[var(--accent-primary-fg)] font-mono tabular-nums font-bold text-[11px] flex items-center justify-center shrink-0">
                  3
                </span>
                <input
                  type="text"
                  value={task3}
                  onChange={(e) => setTask3(e.target.value)}
                  placeholder="Tertiary leverage task (e.g. Read 25 pages of system design)"
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                />
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => { playHapticClick('subtle'); setShowHistory(!showHistory); }}
              className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] flex items-center gap-1.5 transition-colors"
            >
              <History className="w-3.5 h-3.5" />
              <span>Past Retrospectives ({retroHistoryList.length})</span>
              {showHistory ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Retrospective</span>
              </button>
            </div>
          </div>
        </form>

        {/* History drawer */}
        {showHistory && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 pt-3 border-t border-[var(--border-hairline)] max-h-56 overflow-y-auto pr-1"
          >
            <h4 className="text-xs font-bold text-[var(--text-secondary)]">
              Recent Retrospective Logs
            </h4>
            {retroHistoryList.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] italic">No past retrospectives logged yet.</p>
            ) : (
              retroHistoryList.map((r) => (
                <div
                  key={r.date}
                  className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums font-bold text-[var(--accent-primary)]">
                    <span>{r.date}</span>
                    <span className="text-[10px] flex items-center gap-1">
                      <Check className="w-3 h-3" /> Locked
                    </span>
                  </div>
                  {r.learned && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-muted)]">Learned:</span> {r.learned}
                    </p>
                  )}
                  {r.leaked && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-muted)]">Leaked:</span> {r.leaked}
                    </p>
                  )}
                  {r.tomorrowTasks && r.tomorrowTasks.length > 0 && (
                    <div className="text-[11px] text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--text-secondary)]">Rule of 3:</span>{' '}
                      {r.tomorrowTasks.join(' • ')}
                    </div>
                  )}
                </div>
              ))
            )}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};
