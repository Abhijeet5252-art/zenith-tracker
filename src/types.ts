export type TaskCategory = 'deep_work' | 'study' | 'health' | 'admin' | 'leisure' | string;

export type TaskStatus = 'planned' | 'in_progress' | 'completed' | 'missed';

export interface CategoryDefinition {
  id: string;
  name: string;
  color: string; // hex string e.g. '#06b6d4'
  textColor?: string;
  badgeBg?: string;
  iconName?: string;
  isDefault?: boolean;
}

export interface FocusSessionLog {
  id: string;
  timestamp: string; // e.g. "2026-08-22 14:30"
  durationMinutes: number;
  taskId?: string;
  taskTitle?: string;
  taskName?: string;
  category?: string;
  rating: number; // 1 to 5 stars
  focusRating?: number; // alias for rating
  notes?: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string; // emoji or icon label
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
  unlocked: boolean;
  unlockedAt?: string;
  progress: number; // 0 to 100
  progressText: string;
  requirement: string;
}

export type HabitCompletionState = boolean | 'full' | 'no_zero';

export interface RoutineTask {
  id: string;
  title: string;
  category: TaskCategory;
  startTime: string; // "08:00"
  endTime: string;   // "10:00"
  status: TaskStatus;
  notes?: string;
  syncedToGCal?: boolean;
  gcalEventId?: string;
  isAnchorBlock?: boolean; // Locked Recurring Anchor Time-Block
  isLocked?: boolean;
}

export interface HabitItem {
  id: string;
  name: string;
  category: TaskCategory;
  targetDays: number; // e.g. 26 out of 31
  color: string; // Tailwind color class or hex
  description?: string;
  triggerAnchor?: string; // Trigger-Based Habit Stacking anchor (e.g. "After morning shower ➔")
  noZeroBaseline?: string; // Minimum fallback micro-action (e.g. "5 mins / 5 reps")
}

export interface DayHabitState {
  [dayNumber: number]: HabitCompletionState; // boolean | 'full' | 'no_zero'
}

export interface MonthHabitRecord {
  monthKey: string; // "2026-08"
  habitsData: {
    [habitId: string]: DayHabitState;
  };
}

export interface DailyFocusRating {
  date: string; // "YYYY-MM-DD"
  rating: number; // 1 to 5
  notes?: string;
}

export type DisciplineRank = 
  | 'Novice' 
  | 'Apprentice' 
  | 'Disciplined' 
  | 'High Performer' 
  | 'Monk Mode' 
  | 'Zenith Master';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  username?: string;
  password?: string;
  role?: 'admin' | 'user';
  accountType?: 'student' | 'engineer' | 'founder' | 'creator' | 'athlete' | 'executive' | 'general';
  avatar?: string;
  tier: 'Free' | 'Pro' | 'Discipline Elite' | 'Standard';
  currentStreak: number;
  longestStreak?: number;
  totalFocusMinutes: number;
  joinedDate: string;
  // Gamification fields
  xp: number;
  level: number;
  rank: DisciplineRank;
  streakFreezes: number; // 1 per month
  streakFreezesUsed: number;
}

export type FocusModeType = 'pomodoro' | 'short_break' | 'long_break' | 'stopwatch';
export type AmbientSoundType = 'none' | 'rain' | 'waves' | 'binaural' | 'whitenoise';

export interface FocusSessionState {
  mode: FocusModeType;
  durationMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  activeTaskId?: string;
  activeTaskTitle?: string;
  ambientSound: AmbientSoundType;
  volume: number; // 0 to 1
  completedPomodoros: number;
}

export interface AppState {
  currentDate: string; // "YYYY-MM-DD"
  selectedMonth: string; // "YYYY-MM"
  theme: 'light' | 'dark';
  highContrast: boolean;
  autoScheduleEnabled: boolean; // Auto sync tasks with current live time
  tasks: {
    [dateString: string]: RoutineTask[];
  };
  habits: HabitItem[];
  habitRecords: {
    [monthKey: string]: {
      [habitId: string]: DayHabitState;
    };
  };
  dailyRatings: {
    [dateString: string]: DailyFocusRating;
  };
  categories?: CategoryDefinition[];
  focusLogs?: FocusSessionLog[];
  restDays?: number[]; // [0] = Sunday, [6] = Saturday
  achievements?: string[]; // unlocked badge IDs
  gcalConnected: boolean;
  gcalToken: string | null;
  gcalEmail?: string | null;
  currentUser?: UserProfile | null;
  timezoneId?: string;
  deskpadTasks?: { [dateString: string]: DeskpadTask[] };
  retrospectives?: { [dateString: string]: NightlyRetrospective };
}

export interface DeskpadTask {
  id: string;
  text: string;
  completed: boolean;
  createdAt?: string;
}

export interface SkillAuditProject {
  id: string;
  name: string;
  category?: string;
  demand: number; // 0 - 100
  monetization: number; // 0 - 100
  scalability: number; // 0 - 100
  sustainability: number; // 0 - 100
}

export interface NightlyRetrospective {
  date: string;
  learned: string;
  leaked: string;
  tomorrowTasks: string[];
  completedAt?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  modelUsed?: string;
  persona?: string;
  grounded?: boolean;
  searchQueries?: string[];
  sources?: Array<{ title: string; url: string }>;
}

export type ActiveTab = 'dashboard' | 'routine' | 'habits' | 'analytics' | 'focus' | 'coach' | 'settings' | 'admin' | 'public_profile';
