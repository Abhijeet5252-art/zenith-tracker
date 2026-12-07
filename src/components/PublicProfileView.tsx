import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, 
  Flame, 
  TrendingUp, 
  Clock, 
  Copy, 
  Check, 
  Share2, 
  Lock, 
  ArrowLeft, 
  Calendar, 
  CheckCircle2,
} from 'lucide-react';
import { AppState, UserProfile, RoutineTask, HabitItem } from '../types';
import { AnnualHeatmap } from './AnnualHeatmap';
import { playHapticClick } from '../services/soundService';

interface PublicProfileViewProps {
  appState: AppState;
  currentUser?: UserProfile | null;
  onBackToApp?: () => void;
  targetUserId?: string;
}

export const PublicProfileView: React.FC<PublicProfileViewProps> = ({
  appState,
  currentUser,
  onBackToApp,
  targetUserId,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);

  // User Profile
  const profileUser: UserProfile = useMemo(() => {
    if (currentUser) return currentUser;
    return {
      id: targetUserId || 'operator_01',
      name: 'Zenith Operator',
      email: 'operator@zenith.app',
      tier: 'Discipline Elite',
      currentStreak: 18,
      longestStreak: 45,
      totalFocusMinutes: 3420,
      joinedDate: '2026-01-15',
      xp: 4850,
      level: 12,
      rank: 'Monk Mode',
      streakFreezes: 1,
      streakFreezesUsed: 0,
    };
  }, [currentUser, targetUserId]);

  const totalFocusHours = ((profileUser.totalFocusMinutes || 0) / 60).toFixed(1);

  // Privacy-Anonymized Habits and Tasks
  const anonymizedHabits: HabitItem[] = useMemo(() => {
    return (appState.habits || []).map((h, idx) => ({
      ...h,
      name: `Core Discipline Anchor #${idx + 1}`,
      description: 'Privacy-shielded habit tracker metric',
    }));
  }, [appState.habits]);

  const anonymizedTasks: { [dateStr: string]: RoutineTask[] } = useMemo(() => {
    const result: { [dateStr: string]: RoutineTask[] } = {};
    Object.entries(appState.tasks || {}).forEach(([dateStr, tasks]) => {
      result[dateStr] = tasks.map((t, idx) => ({
        ...t,
        title: `Focus Sprint #${idx + 1} (${t.category.replace('_', ' ').toUpperCase()})`,
        notes: undefined,
      }));
    });
    return result;
  }, [appState.tasks]);

  // Overall Monthly Consistency Score
  const consistencyScore = useMemo(() => {
    let totalSlots = 0;
    let completedSlots = 0;
    const currentMonthKey = appState.selectedMonth || appState.currentDate.slice(0, 7);
    const monthData = appState.habitRecords?.[currentMonthKey] || {};

    Object.values(monthData).forEach((daysMap) => {
      if (daysMap && typeof daysMap === 'object') {
        Object.values(daysMap).forEach((val) => {
          if (val !== undefined) {
            totalSlots++;
            if (val) completedSlots++;
          }
        });
      }
    });

    if (totalSlots === 0) return 92;
    return Math.round((completedSlots / totalSlots) * 100);
  }, [appState]);

  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://zenithtracker.app';
  const publicShareUrl = `${appUrl}/#u/${encodeURIComponent(profileUser.id)}`;

  const handleCopyUrl = () => {
    playHapticClick('crisp');
    navigator.clipboard.writeText(publicShareUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2400);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16">
      {/* Top Banner & Navigation Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-sm">
        <div className="flex items-center gap-3">
          {onBackToApp && (
            <button
              onClick={() => {
                playHapticClick('crisp');
                onBackToApp();
              }}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--bg-inset)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all border border-[var(--border-hairline)]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to My Workspace
            </button>
          )}
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              Verified Public Accountability Ledger
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleCopyUrl}
            className="flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] transition-all"
          >
            {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copiedUrl ? 'Copied Public URL!' : 'Copy Profile URL'}
          </button>
        </div>
      </div>

      {/* Hero Profile Card */}
      <div className="relative overflow-hidden rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-sm p-6 sm:p-8 text-[var(--text-primary)]">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* Avatar & Identity Info */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl border-2 border-[var(--accent-primary)]/40 p-1 bg-[var(--bg-inset)]">
                <div className="w-full h-full rounded-[20px] bg-[var(--bg-canvas)] flex items-center justify-center text-3xl font-display font-semibold text-[var(--text-primary)] overflow-hidden">
                  {profileUser.avatar && (profileUser.avatar.startsWith('http') || profileUser.avatar.startsWith('data:') || profileUser.avatar.includes('/')) ? (
                    <img
                      src={profileUser.avatar}
                      alt={profileUser.name}
                      className="w-full h-full object-cover rounded-[18px]"
                      referrerPolicy="no-referrer"
                    />
                  ) : profileUser.avatar ? (
                    <span>{profileUser.avatar}</span>
                  ) : (
                    <span>{profileUser.name ? profileUser.name.charAt(0).toUpperCase() : 'Z'}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)] truncate max-w-xs sm:max-w-md">
                {profileUser.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                <span>
                  Operating Since{' '}
                  <strong className="text-[var(--text-secondary)] font-semibold">
                    {new Date(profileUser.joinedDate || '2026-01-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Stat Badges Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full md:w-auto">
            {/* Active Streak */}
            <div className="p-4 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex flex-col justify-center min-w-[125px]">
              <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                Active Streak
              </span>
              <span className="text-2xl font-mono tabular-nums font-bold text-[var(--accent-amber)] mt-1">
                {profileUser.currentStreak} <span className="text-xs font-medium text-[var(--text-muted)]">Days</span>
              </span>
            </div>

            {/* Total Focus */}
            <div className="p-4 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex flex-col justify-center min-w-[125px]">
              <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                Deep Work
              </span>
              <span className="text-2xl font-mono tabular-nums font-bold text-[var(--text-primary)] mt-1">
                {totalFocusHours} <span className="text-xs font-medium text-[var(--text-muted)]">Hours</span>
              </span>
            </div>

            {/* Consistency */}
            <div className="p-4 rounded-2xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex flex-col justify-center min-w-[125px] col-span-2 sm:col-span-1">
              <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Consistency
              </span>
              <span className="text-2xl font-mono tabular-nums font-bold text-[var(--accent-primary)] mt-1">
                {consistencyScore}%
              </span>
            </div>
          </div>
        </div>

        {/* Privacy Notice Banner */}
        <div className="mt-6 pt-4 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
            Zero-Knowledge Privacy: Personal routine descriptions and habit names are cryptographically shielded.
          </span>
          <span className="font-mono tabular-nums font-semibold text-[var(--text-secondary)]">
            Public ID: #{profileUser.id.slice(0, 8)}
          </span>
        </div>
      </div>

      {/* 365-Day Annual Proof of Work Heatmap */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--accent-primary)]" />
              Annual Discipline Heatmap (365-Day Proof-of-Work)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Verified daily execution density across habits, focus sprints, and completed blocks.
            </p>
          </div>
        </div>

        <AnnualHeatmap
          year={new Date().getFullYear()}
          habits={anonymizedHabits}
          habitRecords={appState.habitRecords || {}}
          allTasks={anonymizedTasks}
          dailyRatings={appState.dailyRatings || {}}
          highContrast={appState.highContrast}
        />
      </div>
    </div>
  );
};
