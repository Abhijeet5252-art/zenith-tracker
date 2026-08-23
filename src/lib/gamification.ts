import { DisciplineRank, UserProfile } from '../types';

export interface RankInfo {
  rank: DisciplineRank;
  minLevel: number;
  maxLevel: number;
  color: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  title: string;
  iconName: string;
}

export const DISCIPLINE_RANKS: RankInfo[] = [
  {
    rank: 'Novice',
    minLevel: 1,
    maxLevel: 4,
    color: '#94a3b8', // Slate
    badgeBg: 'bg-slate-100 dark:bg-slate-800/80',
    badgeBorder: 'border-slate-300 dark:border-slate-700',
    badgeText: 'text-slate-700 dark:text-slate-300',
    title: 'Discipline Novice',
    iconName: 'Shield',
  },
  {
    rank: 'Apprentice',
    minLevel: 5,
    maxLevel: 9,
    color: '#38bdf8', // Sky
    badgeBg: 'bg-sky-50 dark:bg-sky-950/60',
    badgeBorder: 'border-sky-300 dark:border-sky-800',
    badgeText: 'text-sky-700 dark:text-sky-300',
    title: 'Focus Apprentice',
    iconName: 'Sparkles',
  },
  {
    rank: 'Disciplined',
    minLevel: 10,
    maxLevel: 14,
    color: '#f59e0b', // Amber / Gold
    badgeBg: 'bg-amber-50 dark:bg-amber-950/60',
    badgeBorder: 'border-amber-300 dark:border-amber-700',
    badgeText: 'text-amber-700 dark:text-amber-300',
    title: 'Disciplined Warrior',
    iconName: 'Medal',
  },
  {
    rank: 'High Performer',
    minLevel: 15,
    maxLevel: 24,
    color: '#10b981', // Emerald
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    badgeBorder: 'border-emerald-300 dark:border-emerald-700',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    title: 'High Performer',
    iconName: 'Zap',
  },
  {
    rank: 'Monk Mode',
    minLevel: 25,
    maxLevel: 49,
    color: '#8b5cf6', // Violet / Cyan-Purple
    badgeBg: 'bg-purple-50 dark:bg-purple-950/60',
    badgeBorder: 'border-purple-300 dark:border-purple-700',
    badgeText: 'text-purple-700 dark:text-purple-300',
    title: 'Monk Mode Master',
    iconName: 'Flame',
  },
  {
    rank: 'Zenith Master',
    minLevel: 50,
    maxLevel: 999,
    color: '#06b6d4', // Cyan / Radiant Glow
    badgeBg: 'bg-gradient-to-r from-cyan-500/20 via-indigo-500/20 to-purple-500/20',
    badgeBorder: 'border-cyan-400/50',
    badgeText: 'text-cyan-600 dark:text-cyan-300',
    title: 'Zenith Sovereign',
    iconName: 'Crown',
  },
];

export const XP_VALUES = {
  TASK_COMPLETED: 50,
  HABIT_CHECK: 15,
  SEVEN_DAY_STREAK: 100,
  PERFECT_DAY_EXECUTION: 250,
  FOCUS_POMODORO: 75,
};

/**
 * Calculates Level from total XP.
 * Level 1 requires 0 XP. Each level needs 200 * (level - 1) additional XP or gentle quadratic scaling.
 */
export function calculateLevel(xp: number): number {
  if (!xp || xp <= 0) return 1;
  // Level formula: level = Math.floor(Math.sqrt(xp / 150)) + 1
  return Math.floor(Math.sqrt(xp / 120)) + 1;
}

/**
 * Calculates XP required to reach a specific level.
 */
export function getXpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(120 * Math.pow(level - 1, 2));
}

/**
 * Calculates current level progress metrics.
 */
export function getLevelProgress(xp: number): {
  currentLevel: number;
  currentLevelMinXp: number;
  nextLevelXp: number;
  xpInCurrentLevel: number;
  xpNeededForNextLevel: number;
  progressPercent: number;
  rankInfo: RankInfo;
} {
  const currentLevel = calculateLevel(xp);
  const currentLevelMinXp = getXpRequiredForLevel(currentLevel);
  const nextLevelXp = getXpRequiredForLevel(currentLevel + 1);
  const xpNeededForNextLevel = Math.max(1, nextLevelXp - currentLevelMinXp);
  const xpInCurrentLevel = Math.max(0, xp - currentLevelMinXp);
  const progressPercent = Math.min(100, Math.round((xpInCurrentLevel / xpNeededForNextLevel) * 100));

  const rankInfo = getRankInfoForLevel(currentLevel);

  return {
    currentLevel,
    currentLevelMinXp,
    nextLevelXp,
    xpInCurrentLevel,
    xpNeededForNextLevel,
    progressPercent,
    rankInfo,
  };
}

export function getRankInfoForLevel(level: number): RankInfo {
  const matched = DISCIPLINE_RANKS.find((r) => level >= r.minLevel && level <= r.maxLevel);
  return matched || DISCIPLINE_RANKS[0];
}

export function getRankInfoForRank(rank: DisciplineRank): RankInfo {
  const matched = DISCIPLINE_RANKS.find((r) => r.rank === rank);
  return matched || DISCIPLINE_RANKS[0];
}

/**
 * Ensures user profile has valid gamification parameters.
 * New users with 0 XP start cleanly at Level 1 (Novice).
 */
export function sanitizeUserProfile(user: Partial<UserProfile> | null): UserProfile {
  if (!user) {
    return {
      id: 'user-guest',
      name: 'Guest User',
      email: 'warrior@zenith.app',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      tier: 'Standard',
      currentStreak: 0,
      longestStreak: 0,
      totalFocusMinutes: 0,
      joinedDate: new Date().toISOString().slice(0, 10),
      xp: 0,
      level: 1,
      rank: 'Novice',
      streakFreezes: 0,
      streakFreezesUsed: 0,
    };
  }

  const userXp = typeof user.xp === 'number' && !isNaN(user.xp) ? Math.max(0, user.xp) : 0;
  const computedLevel = Math.max(1, calculateLevel(userXp));
  const rankInfo = getRankInfoForLevel(computedLevel);

  const baseUser: UserProfile = {
    id: user.id || `user-${Date.now()}`,
    name: user.name || 'Discipline Warrior',
    email: user.email || 'warrior@zenith.app',
    avatar: user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    tier: user.tier || 'Standard',
    currentStreak: typeof user.currentStreak === 'number' ? Math.max(0, user.currentStreak) : 0,
    longestStreak: typeof user.longestStreak === 'number' ? Math.max(0, user.longestStreak) : 0,
    totalFocusMinutes: typeof user.totalFocusMinutes === 'number' ? Math.max(0, user.totalFocusMinutes) : 0,
    joinedDate: user.joinedDate || new Date().toISOString().slice(0, 10),
    xp: userXp,
    level: computedLevel,
    rank: rankInfo.rank,
    streakFreezes: typeof user.streakFreezes === 'number' ? user.streakFreezes : 0,
    streakFreezesUsed: typeof user.streakFreezesUsed === 'number' ? user.streakFreezesUsed : 0,
  };

  return baseUser;
}

/**
 * Adds XP to a user profile and recalculates their level and discipline rank.
 */
export function addXpToUser(user: UserProfile, amount: number): UserProfile {
  const newXp = Math.max(0, (user.xp || 0) + amount);
  const newLevel = calculateLevel(newXp);
  const newRank = getRankInfoForLevel(newLevel).rank;

  return {
    ...user,
    xp: newXp,
    level: newLevel,
    rank: newRank,
  };
}

/**
 * Consumes a streak freeze token to protect streak on missed day.
 */
export function useStreakFreeze(user: UserProfile): { success: boolean; updatedUser: UserProfile } {
  if ((user.streakFreezes || 0) <= 0) {
    return { success: false, updatedUser: user };
  }

  const updatedUser: UserProfile = {
    ...user,
    streakFreezes: (user.streakFreezes || 1) - 1,
    streakFreezesUsed: (user.streakFreezesUsed || 0) + 1,
  };

  return { success: true, updatedUser };
}

