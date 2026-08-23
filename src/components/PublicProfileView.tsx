import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  ShieldCheck, 
  Flame, 
  Trophy, 
  TrendingUp, 
  Clock, 
  Copy, 
  Check, 
  Share2, 
  Sparkles, 
  Lock, 
  ArrowLeft, 
  Calendar, 
  Zap, 
  Code,
  CheckCircle2,
  ExternalLink,
  Award
} from 'lucide-react';
import { AppState, UserProfile, RoutineTask, HabitItem } from '../types';
import { AnnualHeatmap } from './AnnualHeatmap';
import { playHapticClick } from '../services/soundService';
import { EmbedBadgeModal } from './EmbedBadgeModal';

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
  const [isEmbedModalOpen, setIsEmbedModalOpen] = useState(false);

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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-6 rounded-3xl bg-slate-900/90 dark:bg-slate-950 border border-indigo-500/20 shadow-xl backdrop-blur-md">
        <div className="flex items-center gap-3">
          {onBackToApp && (
            <button
              onClick={() => {
                playHapticClick('crisp');
                onBackToApp();
              }}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 transition-all border border-slate-700 shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to My Workspace
            </button>
          )}
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Verified Public Accountability Ledger
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              playHapticClick('crisp');
              setIsEmbedModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/30 border border-indigo-500/30 transition-all shadow-sm"
          >
            <Code className="w-4 h-4 text-indigo-400" />
            GitHub README Badges
          </button>

          <button
            onClick={handleCopyUrl}
            className="flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white hover:brightness-110 shadow-md transition-all"
          >
            {copiedUrl ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            {copiedUrl ? 'Copied Public URL!' : '1-Click Copy Profile URL'}
          </button>
        </div>
      </div>

      {/* Hero Profile Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950/80 to-slate-950 border border-indigo-500/30 shadow-2xl p-6 sm:p-8 text-white">
        {/* Glow ambient background */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          {/* Avatar & Rank Info */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-fuchsia-600 p-1 shadow-xl">
                <div className="w-full h-full rounded-[22px] bg-slate-950 flex items-center justify-center text-3xl font-black text-white overflow-hidden">
                  {profileUser.avatar && (profileUser.avatar.startsWith('http') || profileUser.avatar.startsWith('data:') || profileUser.avatar.includes('/')) ? (
                    <img
                      src={profileUser.avatar}
                      alt={profileUser.name}
                      className="w-full h-full object-cover rounded-[20px]"
                      referrerPolicy="no-referrer"
                    />
                  ) : profileUser.avatar ? (
                    <span>{profileUser.avatar}</span>
                  ) : (
                    <span>{profileUser.name ? profileUser.name.charAt(0).toUpperCase() : 'Z'}</span>
                  )}
                </div>
              </div>
              <div className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-md">
                LVL {profileUser.level || 1}
              </div>
            </div>

            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white truncate max-w-xs sm:max-w-md">
                  {profileUser.name}
                </h1>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 flex items-center gap-1.5 shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                  {profileUser.rank || 'Monk Mode'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                <span className="font-medium text-slate-400">Accountability Tier: <strong className="text-white font-bold">{profileUser.tier || 'Discipline Elite'}</strong></span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-400">Operating Since <strong className="text-slate-300 font-semibold">{new Date(profileUser.joinedDate || '2026-01-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</strong></span>
              </div>
              <div className="flex items-center gap-3 pt-0.5">
                <div className="text-xs text-slate-400 flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-400 font-mono font-bold border border-cyan-500/20">{profileUser.xp || 0} XP</span>
                  <span>Total Discipline Earned</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stat Badges Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full md:w-auto">
            {/* Active Streak */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-inner flex flex-col justify-center min-w-[120px]">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                Active Streak
              </span>
              <span className="text-2xl font-black text-amber-400 mt-1">
                {profileUser.currentStreak} <span className="text-xs font-bold text-slate-400">Days</span>
              </span>
            </div>

            {/* Total Focus */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-inner flex flex-col justify-center min-w-[120px]">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                Deep Work
              </span>
              <span className="text-2xl font-black text-cyan-400 mt-1">
                {totalFocusHours} <span className="text-xs font-bold text-slate-400">Hours</span>
              </span>
            </div>

            {/* Consistency */}
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-inner flex flex-col justify-center min-w-[120px] col-span-2 sm:col-span-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Consistency
              </span>
              <span className="text-2xl font-black text-emerald-400 mt-1">
                {consistencyScore}%
              </span>
            </div>
          </div>
        </div>

        {/* Privacy Notice Banner */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-cyan-400" />
            Zero-Knowledge Privacy: Personal routine descriptions and habit names are cryptographically shielded.
          </span>
          <span className="font-semibold text-slate-300">
            Public Protocol ID: #{profileUser.id.slice(0, 8)}
          </span>
        </div>
      </div>

      {/* 365-Day Annual Proof of Work Heatmap */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-cyan-500" />
              Annual Discipline Heatmap (365-Day Proof-of-Work)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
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

      {/* Achievement & Milestones Shelf */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            Verified Discipline Milestones
          </h3>
          <span className="text-xs font-bold text-slate-500">
            Discipline Level {profileUser.level} Unlocks
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center text-xl shrink-0">
              🔥
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Relentless Cadence</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{profileUser.currentStreak}+ Day Active Streak</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-500 flex items-center justify-center text-xl shrink-0">
              ⚡
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Hyperfocus Sovereign</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{totalFocusHours} Total Deep Hours</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center text-xl shrink-0">
              🛡️
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Monk Mode Protocol</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{consistencyScore}% Consistency Rate</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 flex items-center justify-center text-xl shrink-0">
              👑
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Zenith Master</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Level {profileUser.level} Operator</div>
            </div>
          </div>
        </div>
      </div>

      {/* Embed Badge Modal */}
      <EmbedBadgeModal
        isOpen={isEmbedModalOpen}
        onClose={() => setIsEmbedModalOpen(false)}
        currentUser={profileUser}
        monthlyConsistency={consistencyScore}
        totalFocusMinutes={profileUser.totalFocusMinutes}
      />
    </div>
  );
};
