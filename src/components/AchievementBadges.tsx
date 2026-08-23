import React, { useState } from 'react';
import { Award, CheckCircle2, Lock, Sparkles, Trophy, Star, ShieldCheck, Flame, Zap, Target } from 'lucide-react';
import { AppState, AchievementBadge } from '../types';

interface AchievementBadgesProps {
  appState: AppState;
  onClaimReward?: (badgeId: string) => void;
}

export function evaluateBadges(state: AppState): AchievementBadge[] {
  // 1. Total habit checks & streaks
  let totalHabitChecks = 0;
  let maxHabitStreak = 0;
  
  if (state.habitRecords) {
    Object.values(state.habitRecords).forEach((monthData) => {
      if (monthData && typeof monthData === 'object') {
        Object.values(monthData).forEach((habitVal: any) => {
          if (habitVal && typeof habitVal === 'object') {
            if (habitVal.days) {
              const completedCount = Object.values(habitVal.days).filter((d: any) => d?.completed).length;
              totalHabitChecks += completedCount;
              if (habitVal.streak && habitVal.streak > maxHabitStreak) {
                maxHabitStreak = habitVal.streak;
              }
            } else {
              // Direct day boolean map: { [day: number]: boolean }
              let curStreak = 0;
              for (let d = 1; d <= 31; d++) {
                if (habitVal[d]) {
                  totalHabitChecks += 1;
                  curStreak += 1;
                  if (curStreak > maxHabitStreak) maxHabitStreak = curStreak;
                } else {
                  curStreak = 0;
                }
              }
            }
          }
        });
      }
    });
  }

  // Also factor in current user streak
  if (state.currentUser?.currentStreak && state.currentUser.currentStreak > maxHabitStreak) {
    maxHabitStreak = state.currentUser.currentStreak;
  }

  // 2. Focus logs metrics
  const focusLogs = state.focusLogs || [];
  const loggedMinutes = focusLogs.reduce((acc, log) => acc + (log.durationMinutes || 0), 0);
  const userMinutes = state.currentUser?.totalFocusMinutes || 0;
  const totalFocusMinutes = Math.max(loggedMinutes, userMinutes);
  const maxSingleSessionMinutes = focusLogs.reduce((max, log) => Math.max(max, log.durationMinutes || 0), 0);

  // 3. Level / Rank
  const userLevel = state.currentUser?.level || 1;

  // 4. Rest days configured
  const hasRestDayConfigured = (state.restDays && state.restDays.length > 0);

  // 5. Consecutive high scores
  let highExecutionDays = 0;
  if (state.dailyRatings) {
    Object.values(state.dailyRatings).forEach((r: any) => {
      if (r && (r.score >= 95 || r.rating >= 5)) highExecutionDays += 1;
    });
  }

  // Badges array
  const badges: AchievementBadge[] = [
    {
      id: 'bronze_anchor',
      title: 'Bronze Anchor',
      description: 'Maintain a continuous 7-day streak on any tracked habit.',
      icon: 'Anchor',
      tier: 'bronze',
      unlocked: maxHabitStreak >= 7,
      progress: Math.min(100, Math.round((maxHabitStreak / 7) * 100)),
      progressText: `${Math.min(7, maxHabitStreak)} / 7 Days`,
      requirement: '7-Day Habit Streak',
    },
    {
      id: 'silver_centurion',
      title: 'Silver Centurion',
      description: 'Accumulate 50+ total hours (3,000 mins) of logged Deep Work focus.',
      icon: 'Clock',
      tier: 'silver',
      unlocked: totalFocusMinutes >= 3000,
      progress: Math.min(100, Math.round((totalFocusMinutes / 3000) * 100)),
      progressText: `${Math.round(totalFocusMinutes / 60)} / 50 Hours`,
      requirement: '50h Deep Work Time',
    },
    {
      id: 'gold_zenith',
      title: 'Gold Zenith Sovereign',
      description: 'Achieve 5+ days with an immaculate 95%+ protocol execution score.',
      icon: 'Crown',
      tier: 'gold',
      unlocked: highExecutionDays >= 5,
      progress: Math.min(100, Math.round((highExecutionDays / 5) * 100)),
      progressText: `${Math.min(5, highExecutionDays)} / 5 High-Score Days`,
      requirement: '5 Immaculate Execution Days',
    },
    {
      id: 'hyperfocus_monk',
      title: 'Hyperfocus Monk',
      description: 'Complete an unbroken 90-minute deep focus immersion timer.',
      icon: 'Flame',
      tier: 'gold',
      unlocked: maxSingleSessionMinutes >= 90,
      progress: Math.min(100, Math.round((maxSingleSessionMinutes / 90) * 100)),
      progressText: `${Math.min(90, maxSingleSessionMinutes)} / 90 Mins`,
      requirement: '90m Single Immersion',
    },
    {
      id: 'century_club',
      title: 'Century Club',
      description: 'Log 100 verified routine and habit check-offs.',
      icon: 'Target',
      tier: 'silver',
      unlocked: totalHabitChecks >= 100,
      progress: Math.min(100, Math.round((totalHabitChecks / 100) * 100)),
      progressText: `${Math.min(100, totalHabitChecks)} / 100 Checks`,
      requirement: '100 Completed Checks',
    },
    {
      id: 'diamond_discipline',
      title: 'Diamond Sovereign',
      description: 'Reach Level 25+ (Monk Mode or Zenith Sovereign Rank).',
      icon: 'Zap',
      tier: 'diamond',
      unlocked: userLevel >= 25,
      progress: Math.min(100, Math.round((userLevel / 25) * 100)),
      progressText: `Level ${userLevel} / 25`,
      requirement: 'Level 25 Monk Mode',
    },
    {
      id: 'grace_preserver',
      title: 'Grace Preserver',
      description: 'Configure Scheduled Rest Days to safeguard neurological recovery.',
      icon: 'Shield',
      tier: 'bronze',
      unlocked: !!hasRestDayConfigured,
      progress: hasRestDayConfigured ? 100 : 0,
      progressText: hasRestDayConfigured ? '1 / 1 Configured' : '0 / 1 Configured',
      requirement: 'Enable Rest Days in Settings',
    },
  ];

  return badges;
}

const TIER_COLORS = {
  bronze: {
    border: 'border-amber-600/40 dark:border-amber-700/60',
    bg: 'bg-amber-500/10',
    badge: 'bg-amber-600/20 text-amber-800 dark:text-amber-300 border-amber-500/30',
    glow: 'from-amber-600/20 to-orange-600/10',
    text: 'text-amber-700 dark:text-amber-300',
  },
  silver: {
    border: 'border-slate-400/50 dark:border-slate-500/50',
    bg: 'bg-slate-500/10',
    badge: 'bg-slate-500/20 text-slate-700 dark:text-slate-300 border-slate-400/30',
    glow: 'from-slate-400/20 to-zinc-500/10',
    text: 'text-slate-700 dark:text-slate-200',
  },
  gold: {
    border: 'border-amber-400/60 dark:border-amber-400/40',
    bg: 'bg-amber-400/10',
    badge: 'bg-amber-400/20 text-amber-700 dark:text-amber-300 border-amber-400/40',
    glow: 'from-amber-400/20 via-yellow-500/20 to-amber-500/10',
    text: 'text-amber-600 dark:text-amber-400',
  },
  diamond: {
    border: 'border-cyan-400/60 dark:border-cyan-400/40',
    bg: 'bg-cyan-500/10',
    badge: 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border-cyan-400/40',
    glow: 'from-cyan-500/20 via-indigo-500/20 to-purple-500/10',
    text: 'text-cyan-600 dark:text-cyan-300',
  },
};

export const AchievementBadges: React.FC<AchievementBadgesProps> = ({ appState }) => {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const badges = evaluateBadges(appState);

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const filteredBadges = badges.filter((b) => {
    if (filter === 'unlocked') return b.unlocked;
    if (filter === 'locked') return !b.unlocked;
    return true;
  });

  return (
    <div id="achievement-badges-container" className="space-y-6">
      {/* Header Stat Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white shadow-lg border border-indigo-500/20">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 flex items-center justify-center shadow-md font-bold text-xl">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              Zenith Milestone Badges
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                {unlockedCount} / {badges.length} Unlocked
              </span>
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Proof of neuro-discipline, deep work stamina, and sustained habit consistency.
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-800/80 rounded-xl border border-slate-700/60 self-start sm:self-auto">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
              filter === 'all' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            All ({badges.length})
          </button>
          <button
            onClick={() => setFilter('unlocked')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
              filter === 'unlocked' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            Unlocked ({unlockedCount})
          </button>
          <button
            onClick={() => setFilter('locked')}
            className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
              filter === 'locked' ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            In Progress ({badges.length - unlockedCount})
          </button>
        </div>
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBadges.map((badge) => {
          const tierStyle = TIER_COLORS[badge.tier];
          return (
            <div
              key={badge.id}
              id={`badge-card-${badge.id}`}
              className={`relative overflow-hidden rounded-2xl p-5 border transition-all duration-300 ${
                badge.unlocked
                  ? `bg-white dark:bg-slate-900 ${tierStyle.border} shadow-sm hover:shadow-md`
                  : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800/80 opacity-80'
              }`}
            >
              {/* Glow Accent */}
              {badge.unlocked && (
                <div
                  className={`absolute -top-12 -right-12 w-28 h-28 rounded-full bg-gradient-to-br ${tierStyle.glow} blur-xl pointer-events-none`}
                />
              )}

              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl shadow-sm border ${
                      badge.unlocked
                        ? `${tierStyle.bg} ${tierStyle.border} ${tierStyle.text}`
                        : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    {badge.id === 'bronze_anchor' && <Award className="w-6 h-6" />}
                    {badge.id === 'silver_centurion' && <Sparkles className="w-6 h-6" />}
                    {badge.id === 'gold_zenith' && <Trophy className="w-6 h-6" />}
                    {badge.id === 'hyperfocus_monk' && <Flame className="w-6 h-6" />}
                    {badge.id === 'century_club' && <Target className="w-6 h-6" />}
                    {badge.id === 'diamond_discipline' && <Zap className="w-6 h-6" />}
                    {badge.id === 'grace_preserver' && <ShieldCheck className="w-6 h-6" />}
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                      {badge.title}
                    </h4>
                    <span
                      className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border mt-0.5 ${tierStyle.badge}`}
                    >
                      {badge.tier} Tier
                    </span>
                  </div>
                </div>

                {badge.unlocked ? (
                  <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800/60">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Unlocked
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400 text-xs font-medium bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                    <Lock className="w-3.5 h-3.5" />
                    Locked
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4 min-h-[36px]">
                {badge.description}
              </p>

              {/* Progress Bar */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div className="flex justify-between items-center text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <span>Progress</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{badge.progressText}</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      badge.unlocked
                        ? 'bg-gradient-to-r from-emerald-500 to-cyan-500'
                        : 'bg-gradient-to-r from-cyan-500 to-indigo-500'
                    }`}
                    style={{ width: `${badge.progress}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
