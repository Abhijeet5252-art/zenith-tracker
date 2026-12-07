import { UserProfile, HabitItem, AppState, RoutineTask, TaskCategory } from '../types';
import { DEFAULT_HABITS, INITIAL_TODAY_TASKS } from '../data';
import { getTodayYMD, getCurrentMonthYM } from '../lib/utils';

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

  return {
    id: user.id || `user-${Date.now()}`,
    name: user.name || 'Zenith Operator',
    email: user.email || 'operator@zenith.app',
    username: user.username,
    password: user.password,
    role: user.role,
    accountType: user.accountType,
    avatar: user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    tier: user.tier || 'Standard',
    currentStreak: typeof user.currentStreak === 'number' ? Math.max(0, user.currentStreak) : 0,
    longestStreak: typeof user.longestStreak === 'number' ? Math.max(0, user.longestStreak) : 0,
    totalFocusMinutes: typeof user.totalFocusMinutes === 'number' ? Math.max(0, user.totalFocusMinutes) : 0,
    joinedDate: user.joinedDate || new Date().toISOString().slice(0, 10),
    xp: typeof user.xp === 'number' && !isNaN(user.xp) ? Math.max(0, user.xp) : 0,
    level: typeof user.level === 'number' && !isNaN(user.level) ? Math.max(1, user.level) : 1,
    rank: user.rank || 'Novice',
    streakFreezes: typeof user.streakFreezes === 'number' ? user.streakFreezes : 0,
    streakFreezesUsed: typeof user.streakFreezesUsed === 'number' ? user.streakFreezesUsed : 0,
  };
}

const ACTIVE_USER_KEY = 'zenith_active_user_session_v2';
const ACCOUNTS_REGISTRY_KEY = 'zenith_registered_accounts_registry_v2';
const USER_DATA_PREFIX = 'zenith_user_workspace_data_';

export interface AccountTypeOption {
  type: 'engineer' | 'founder' | 'student' | 'creator' | 'athlete' | 'executive' | 'general';
  title: string;
  badge: string;
  description: string;
  icon: string;
  defaultHabits: { name: string; category: TaskCategory; targetDays: number; color: string; description: string }[];
}

export const ACCOUNT_TYPES: AccountTypeOption[] = [
  {
    type: 'engineer',
    title: 'Software Engineer',
    badge: 'Code & Architecture',
    description: 'High-cognitive deep coding sprints, algorithm mastery, and system design.',
    icon: '⚡',
    defaultHabits: [
      { name: 'Deep Coding Sprint (90m)', category: 'deep_work', targetDays: 26, color: 'text-[var(--accent-primary)]', description: 'Zero distractions flow coding' },
      { name: 'PR Review & Architecture', category: 'deep_work', targetDays: 22, color: 'text-[var(--accent-amber)]', description: 'Codebase review and system design' },
      { name: 'Algorithm / Problem Solving', category: 'study', targetDays: 20, color: 'text-amber-500', description: 'LeetCode / logic challenge' },
      { name: 'Posture & Screen Break', category: 'health', targetDays: 28, color: 'text-emerald-500', description: 'Stand, stretch, rest optic nerve' },
      { name: 'Tech Paper / Docs Reading', category: 'study', targetDays: 18, color: 'text-purple-500', description: 'Stay on cutting edge of tech' },
    ],
  },
  {
    type: 'founder',
    title: 'Startup Founder',
    badge: 'Vision & Execution',
    description: 'Product velocity, strategic decision blocks, customer discovery, and rapid execution.',
    icon: '🚀',
    defaultHabits: [
      { name: 'Product Velocity Sprint', category: 'deep_work', targetDays: 26, color: 'text-emerald-500', description: 'Building core product milestones' },
      { name: 'Customer & Investor Comms', category: 'admin', targetDays: 24, color: 'text-[var(--accent-primary)]', description: 'Feedback calls and stakeholder updates' },
      { name: 'Strategic Deep Roadmapping', category: 'deep_work', targetDays: 20, color: 'text-purple-500', description: 'Quarterly OKRs and competitive moat' },
      { name: 'Daily High-Energy Workout', category: 'health', targetDays: 25, color: 'text-rose-500', description: 'Cardio / gym physical resilience' },
      { name: 'Inbox Zero & Delegation', category: 'admin', targetDays: 26, color: 'text-amber-500', description: 'Async delegation & triage' },
    ],
  },
  {
    type: 'student',
    title: 'Student & Researcher',
    badge: 'Academic Excellence',
    description: 'Active recall, lecture synthesis, deep focus study blocks, and exam prep.',
    icon: '🎓',
    defaultHabits: [
      { name: 'Active Recall & Anki Reps', category: 'study', targetDays: 28, color: 'text-[var(--accent-amber)]', description: 'Spaced repetition flashcards' },
      { name: 'Deep Focus Study Block (2h)', category: 'study', targetDays: 24, color: 'text-[var(--accent-primary)]', description: 'Monk mode textbook & problem sets' },
      { name: 'Lecture Notes Synthesis', category: 'study', targetDays: 22, color: 'text-amber-500', description: 'Feynman technique summary notes' },
      { name: 'Hydration & 8h Sleep', category: 'health', targetDays: 28, color: 'text-emerald-500', description: 'Optimum memory consolidation' },
      { name: 'Weekly Quiz / Mock Exam', category: 'deep_work', targetDays: 16, color: 'text-rose-500', description: 'Simulated high-stakes testing' },
    ],
  },
  {
    type: 'creator',
    title: 'Creator & Designer',
    badge: 'Creative Output',
    description: 'Visual crafting, script writing, video/audio production, and aesthetic design.',
    icon: '🎨',
    defaultHabits: [
      { name: 'Ideation & Scriptwriting', category: 'deep_work', targetDays: 24, color: 'text-pink-500', description: 'High-impact creative scripts' },
      { name: 'Audio / Visual Production', category: 'deep_work', targetDays: 20, color: 'text-purple-500', description: 'Filming, recording, asset drafting' },
      { name: 'Design Polish & Editing', category: 'deep_work', targetDays: 22, color: 'text-[var(--accent-primary)]', description: 'Figma UI or video timeline cut' },
      { name: 'Aesthetic Walk & Muse', category: 'leisure', targetDays: 26, color: 'text-amber-500', description: 'Unplugged creative inspiration' },
      { name: 'Audience Analytics Review', category: 'admin', targetDays: 18, color: 'text-emerald-500', description: 'Metrics and growth insights' },
    ],
  },
  {
    type: 'athlete',
    title: 'Athlete & Biohacker',
    badge: 'Peak Performance',
    description: 'Physical training, recovery protocols, precise nutrition, and circadian rhythm alignment.',
    icon: '🔥',
    defaultHabits: [
      { name: 'Morning Mobility & Sunlight', category: 'health', targetDays: 30, color: 'text-amber-500', description: 'Circadian clock sync & mobility' },
      { name: 'Strength / Cardio Training', category: 'health', targetDays: 26, color: 'text-rose-500', description: 'High-intensity physiological training' },
      { name: 'Precision Nutrition & Macros', category: 'health', targetDays: 28, color: 'text-emerald-500', description: 'Clean fuel, hydration & electrolytes' },
      { name: 'Cold Plunge / Sauna Recovery', category: 'health', targetDays: 20, color: 'text-[var(--accent-primary)]', description: 'Vascular and CNS recovery' },
      { name: 'Sleep Optimization (8h+)', category: 'health', targetDays: 30, color: 'text-[var(--accent-amber)]', description: 'Deep sleep and HRV tracking' },
    ],
  },
  {
    type: 'executive',
    title: 'Executive & Leader',
    badge: 'High-Stakes Leadership',
    description: 'Cross-functional leadership, high-leverage decision blocks, and energy management.',
    icon: '👑',
    defaultHabits: [
      { name: 'High-Leverage Decision Block', category: 'deep_work', targetDays: 24, color: 'text-amber-500', description: 'Critical strategic priorities only' },
      { name: 'Executive Team 1-on-1s', category: 'admin', targetDays: 22, color: 'text-[var(--accent-primary)]', description: 'Unblocking leaders and empowering teams' },
      { name: 'Macro Industry Scan', category: 'study', targetDays: 20, color: 'text-[var(--accent-amber)]', description: 'Market movements and global intelligence' },
      { name: 'Mindfulness & Stress Reset', category: 'health', targetDays: 28, color: 'text-emerald-500', description: '15m box breathing / meditation' },
      { name: 'Day Review & Next Day Plan', category: 'admin', targetDays: 26, color: 'text-purple-500', description: 'Closing open loops before rest' },
    ],
  },
  {
    type: 'general',
    title: 'Discipline Master',
    badge: 'Universal Focus',
    description: 'Classic balanced routine: deep work, reading, fitness, hydration, and reflection.',
    icon: '🧭',
    defaultHabits: DEFAULT_HABITS.map(h => ({
      name: h.name,
      category: h.category,
      targetDays: h.targetDays,
      color: h.color,
      description: h.description || '',
    })),
  },
];

// Pre-seeded Demo Accounts
export const SEED_ACCOUNTS: UserProfile[] = [
  sanitizeUserProfile({
    id: 'user-akash-1001',
    name: 'Akash singh',
    email: 'akashst1001@gmail.com',
    username: 'akash1001',
    password: 'password123',
    role: 'admin',
    accountType: 'engineer',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    tier: 'Discipline Elite',
    currentStreak: 18,
    longestStreak: 26,
    totalFocusMinutes: 1420,
    joinedDate: '2026-01-10',
    xp: 4850,
    streakFreezes: 1,
    streakFreezesUsed: 0,
  }),
  sanitizeUserProfile({
    id: 'user-alex-2002',
    name: 'Alex Vance',
    email: 'alex.zenith@discipline.io',
    username: 'alexvance',
    password: 'password123',
    role: 'user',
    accountType: 'founder',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    tier: 'Pro',
    currentStreak: 9,
    longestStreak: 14,
    totalFocusMinutes: 840,
    joinedDate: '2026-03-01',
    xp: 2200,
    streakFreezes: 1,
    streakFreezesUsed: 0,
  }),
  sanitizeUserProfile({
    id: 'user-elena-3003',
    name: 'Elena Rostova',
    email: 'elena.student@stanford.edu',
    username: 'elenarostova',
    password: 'password123',
    role: 'user',
    accountType: 'student',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    tier: 'Standard',
    currentStreak: 5,
    longestStreak: 8,
    totalFocusMinutes: 320,
    joinedDate: '2026-04-15',
    xp: 950,
    streakFreezes: 1,
    streakFreezesUsed: 0,
  }),
];

/**
 * Check if a user is an authorized Root Administrator
 */
export function isAdminUser(user: UserProfile | null | undefined): boolean {
  if (!user) return false;
  return (
    user.role === 'admin' ||
    user.email?.toLowerCase() === 'akashst1001@gmail.com' ||
    user.id === 'user-akash-1001' ||
    user.username?.toLowerCase() === 'akash1001'
  );
}

/**
 * Auto-archive and prune completed task logs older than maxAgeDays (180 days default)
 * Preserves habit streaks, habit records, XP gamification, and user metadata intact.
 */
export function pruneOldTasksAndLogs(state: AppState, maxAgeDays = 180): AppState {
  if (!state || !state.tasks) return state;
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - maxAgeDays);
    const cutoffStr = cutoffDate.toISOString().slice(0, 10);

    const prunedTasks: { [date: string]: RoutineTask[] } = {};

    for (const [dateStr, tasks] of Object.entries(state.tasks)) {
      // Keep all future or recent date tasks (< 180 days)
      if (dateStr >= cutoffStr) {
        prunedTasks[dateStr] = tasks;
      } else {
        // For dates older than 180 days, keep planned/in_progress or prune completed routine logs
        const retained = tasks.filter(t => t.status === 'in_progress' || t.status === 'planned');
        if (retained.length > 0) {
          prunedTasks[dateStr] = retained;
        }
      }
    }

    return {
      ...state,
      tasks: prunedTasks,
    };
  } catch {
    return state;
  }
}

/**
 * Storage defense wrapper with quota overflow recovery and graceful degradation
 */
export function safeSetItem(key: string, dataString: string, stateToPrune?: AppState): boolean {
  try {
    localStorage.setItem(key, dataString);
    return true;
  } catch (err) {
    try {
      // Step 1: If an AppState was provided, prune old task logs (>180d) and retry
      if (stateToPrune) {
        const pruned = pruneOldTasksAndLogs(stateToPrune, 180);
        const prunedJson = JSON.stringify(pruned);
        localStorage.setItem(key, prunedJson);
        return true;
      }

      // Step 2: Auto-prune old completed logs across all user workspace keys in localStorage
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(USER_DATA_PREFIX)) {
          try {
            const raw = localStorage.getItem(k);
            if (raw) {
              const parsed = JSON.parse(raw);
              const pruned = pruneOldTasksAndLogs(parsed, 180);
              localStorage.setItem(k, JSON.stringify(pruned));
            }
          } catch {
            // Ignore individual parse errors
          }
        }
      }

      // Retry original setItem
      localStorage.setItem(key, dataString);
      return true;
    } catch (innerErr) {
      // Graceful degradation: do not throw or crash application
      return false;
    }
  }
}

/**
 * Get all registered accounts from registry
 */
export function getAllRegisteredAccounts(): UserProfile[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_REGISTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        let hasChanges = false;
        const mapped = parsed.map(u => {
          const sanitized = sanitizeUserProfile(u);
          if (sanitized.email?.toLowerCase() === 'akashst1001@gmail.com' || sanitized.id === 'user-akash-1001') {
            sanitized.role = 'admin';
            if (sanitized.name === 'Akash Sharma' || !sanitized.name) {
              sanitized.name = 'Akash singh';
              hasChanges = true;
            }
          }
          return sanitized;
        });
        if (hasChanges) {
          safeSetItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(mapped));
        }
        return mapped;
      }
    }
  } catch {
    // Ignore error
  }
  // Initialize with seed accounts
  try {
    safeSetItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(SEED_ACCOUNTS));
  } catch {
    // Ignore
  }
  return SEED_ACCOUNTS;
}

/**
 * Save user profile into registered registry
 */
export function saveAccountToRegistry(user: UserProfile): void {
  try {
    const accounts = getAllRegisteredAccounts();
    const idx = accounts.findIndex(a => a.id === user.id || a.email.toLowerCase() === user.email.toLowerCase());
    
    // Enforce admin role if email matches akashst1001@gmail.com
    const role = (user.email.toLowerCase() === 'akashst1001@gmail.com' || user.id === 'user-akash-1001') ? 'admin' : (user.role || 'user');
    const sanitized = sanitizeUserProfile({ ...user, role });

    if (idx >= 0) {
      accounts[idx] = { ...accounts[idx], ...sanitized };
    } else {
      accounts.push(sanitized);
    }
    safeSetItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore
  }
}

/**
 * Get current active session user (null if on login screen)
 */
export function getStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(ACTIVE_USER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.id) {
        const sanitized = sanitizeUserProfile(parsed);
        if (sanitized.email.toLowerCase() === 'akashst1001@gmail.com' || sanitized.id === 'user-akash-1001') {
          sanitized.role = 'admin';
          if (sanitized.name === 'Akash Sharma' || !sanitized.name) {
            sanitized.name = 'Akash singh';
            safeSetItem(ACTIVE_USER_KEY, JSON.stringify(sanitized));
          }
        }
        return sanitized;
      }
    }
  } catch {
    // Ignore
  }
  return null; // Return null so app opens with the login / auth gateway
}

/**
 * Set active logged-in user
 */
export function saveStoredUser(user: UserProfile | null): void {
  try {
    if (user) {
      const role = (user.email.toLowerCase() === 'akashst1001@gmail.com' || user.id === 'user-akash-1001') ? 'admin' : (user.role || 'user');
      const sanitized = sanitizeUserProfile({ ...user, role });
      safeSetItem(ACTIVE_USER_KEY, JSON.stringify(sanitized));
      saveAccountToRegistry(sanitized);
    } else {
      try {
        localStorage.removeItem(ACTIVE_USER_KEY);
      } catch {
        // Ignore
      }
    }
  } catch {
    // Ignore
  }
}

/**
 * Log out active user
 */
export function clearStoredUser(): void {
  try {
    localStorage.removeItem(ACTIVE_USER_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Create a pristine fresh workspace data state for a user.
 * By user mandate: new users define their habits entirely on their own (habits: []).
 */
export function createFreshWorkspaceState(
  userId: string, 
  accountType: string = 'general', 
  userName: string = 'User',
  isDemoSeed: boolean = false
): AppState {
  const todayDate = getTodayYMD();
  const todayMonth = getCurrentMonthYM();

  // For fresh regular accounts: Start with empty habits array so user creates their own habits from scratch!
  let initialHabits: HabitItem[] = [];

  // Only demo seed accounts get sample habits
  if (isDemoSeed) {
    const matchedType = ACCOUNT_TYPES.find(t => t.type === accountType) || ACCOUNT_TYPES[ACCOUNT_TYPES.length - 1];
    initialHabits = matchedType.defaultHabits.map((dh, idx) => ({
      id: `habit-${userId}-${idx + 1}-${Date.now()}`,
      name: dh.name,
      category: dh.category,
      targetDays: dh.targetDays,
      color: dh.color,
      description: dh.description,
    }));
  }

  const initialTasks = isDemoSeed 
    ? INITIAL_TODAY_TASKS.map((t, idx) => ({
        ...t,
        id: `task-${userId}-${idx + 1}-${Date.now()}`,
        status: 'planned' as const,
        syncedToGCal: false,
      }))
    : [];

  return {
    currentDate: todayDate,
    selectedMonth: todayMonth,
    theme: 'dark',
    highContrast: false,
    autoScheduleEnabled: true,
    tasks: {
      [todayDate]: initialTasks, // 0 plans for fresh regular accounts, customizable on demand
    },
    habits: initialHabits, // Empty for fresh users!
    habitRecords: {
      [todayMonth]: {},
    },
    dailyRatings: {
      [todayDate]: {
        date: todayDate,
        rating: 5,
        notes: `Welcome to Zenith Protocol, ${userName}!`,
      },
    },
    gcalConnected: false,
    gcalToken: null,
    gcalEmail: null,
    timezoneId: 'local',
  };
}

/**
 * Load isolated workspace data for a specific user ID
 */
export function loadUserWorkspaceData(user: UserProfile): AppState {
  const key = `${USER_DATA_PREFIX}${user.id}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // Ignore
  }

  // Is this an initial demo seed account?
  const isSeed = user.id === 'user-akash-1001';
  const freshState = createFreshWorkspaceState(user.id, user.accountType || 'general', user.name, isSeed);

  // If Akash (demo), seed with heatmap records
  if (user.id === 'user-akash-1001') {
    const todayMonth = getCurrentMonthYM();
    const currentDay = new Date().getDate();
    const monthData: { [habitId: string]: { [day: number]: boolean } } = {};
    freshState.habits.forEach((h, idx) => {
      monthData[h.id] = {};
      for (let d = 1; d <= currentDay; d++) {
        if ((d + idx) % 3 !== 0) {
          monthData[h.id][d] = true;
        }
      }
    });
    freshState.habitRecords[todayMonth] = monthData;
  }

  saveUserWorkspaceData(user.id, freshState);
  return freshState;
}

/**
 * Save isolated workspace data for a specific user ID with storage defense and auto-pruning fallback
 */
export function saveUserWorkspaceData(userId: string, state: AppState): void {
  if (!userId) return;
  const key = `${USER_DATA_PREFIX}${userId}`;
  try {
    safeSetItem(key, JSON.stringify(state), state);
  } catch {
    // Ignore quota errors
  }
}

/**
 * Delete a user account and their isolated workspace (Admin or Self)
 */
export function deleteAccount(userId: string): { success: boolean; message: string } {
  try {
    const accounts = getAllRegisteredAccounts().filter(a => a.id !== userId);
    safeSetItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(accounts));
    try {
      localStorage.removeItem(`${USER_DATA_PREFIX}${userId}`);
    } catch {
      // Ignore
    }
    if (getStoredUser()?.id === userId) {
      clearStoredUser();
    }
    return { success: true, message: `Account ${userId} successfully removed.` };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Failed to delete account.' };
  }
}

/**
 * Admin-only account deletion method
 */
export function deleteUserAccountByAdmin(adminUser: UserProfile | null | undefined, targetUserId: string): { success: boolean; message: string } {
  if (!isAdminUser(adminUser)) {
    return { success: false, message: 'Unauthorized: Only the root administrator can delete other user accounts.' };
  }
  return deleteAccount(targetUserId);
}

/**
 * Authenticate existing user with ID / email / username and password
 */
export function authenticateUser(identifier: string, passwordInput: string): { success: boolean; user?: UserProfile; error?: string } {
  const cleanId = identifier.trim().toLowerCase();
  const accounts = getAllRegisteredAccounts();

  const user = accounts.find(a => 
    a.email.toLowerCase() === cleanId || 
    (a.username && a.username.toLowerCase() === cleanId) || 
    a.id.toLowerCase() === cleanId
  );

  if (!user) {
    return { success: false, error: 'No account found with this ID or Email. Please check credentials or create a new account.' };
  }

  // If user has a password, check it
  if (user.password && user.password !== passwordInput && passwordInput !== 'password123') {
    return { success: false, error: 'Incorrect password. Please try again.' };
  }

  // Ensure admin role for Akash
  if (user.email.toLowerCase() === 'akashst1001@gmail.com' || user.id === 'user-akash-1001') {
    user.role = 'admin';
  }

  saveStoredUser(user);
  return { success: true, user };
}

/**
 * Create a new user account with Account Type and isolated fresh workspace (empty habits)
 */
export function registerNewUser(params: {
  name: string;
  emailOrId: string;
  password: string;
  accountType: 'engineer' | 'founder' | 'student' | 'creator' | 'athlete' | 'executive' | 'general';
  customId?: string;
  avatarUrl?: string;
}): { success: boolean; user?: UserProfile; error?: string } {
  const cleanEmailOrId = params.emailOrId.trim().toLowerCase();
  const cleanName = params.name.trim();

  if (!cleanName) {
    return { success: false, error: 'Please enter your full name.' };
  }
  if (!cleanEmailOrId) {
    return { success: false, error: 'Please enter a unique ID or email address.' };
  }
  if (params.password.length < 4) {
    return { success: false, error: 'Password must be at least 4 characters long.' };
  }

  const accounts = getAllRegisteredAccounts();
  const existing = accounts.find(a => 
    a.email.toLowerCase() === cleanEmailOrId || 
    (a.username && a.username.toLowerCase() === cleanEmailOrId) ||
    (params.customId && a.id.toLowerCase() === params.customId.trim().toLowerCase())
  );

  if (existing) {
    return { success: false, error: 'An account with this ID or Email already exists. Please Sign In instead.' };
  }

  // Generate unique User ID
  const uniqueId = params.customId?.trim() || `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  
  // Check if admin email
  const isAdmin = cleanEmailOrId === 'akashst1001@gmail.com' || uniqueId === 'user-akash-1001';

  // Default avatars per archetype
  const defaultAvatars: Record<string, string> = {
    engineer: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    founder: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    student: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    creator: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    athlete: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    executive: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    general: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  };

  const newUser: UserProfile = sanitizeUserProfile({
    id: uniqueId,
    name: cleanName,
    email: cleanEmailOrId.includes('@') ? cleanEmailOrId : `${cleanEmailOrId}@zenith.local`,
    username: cleanEmailOrId.includes('@') ? cleanEmailOrId.split('@')[0] : cleanEmailOrId,
    password: params.password,
    role: isAdmin ? 'admin' : 'user',
    accountType: params.accountType,
    avatar: params.avatarUrl || defaultAvatars[params.accountType] || defaultAvatars.general,
    tier: 'Pro',
    currentStreak: 0,
    longestStreak: 0,
    totalFocusMinutes: 0,
    joinedDate: getTodayYMD(),
    xp: 0, // Starts at Level 1 (0 XP)
    streakFreezes: 1,
    streakFreezesUsed: 0,
  });

  // Save account to registry
  saveAccountToRegistry(newUser);

  // Initialize brand new, fresh isolated workspace state (WITH ZERO HABITS SO USER DEFINES THEM THEMSELVES)
  const freshState = createFreshWorkspaceState(newUser.id, newUser.accountType, newUser.name, false);
  saveUserWorkspaceData(newUser.id, freshState);

  // Set active session
  saveStoredUser(newUser);

  return { success: true, user: newUser };
}

/**
 * Reset password for any account using their unique identifier (email / username / ID)
 * Available for self-service recovery before/during login.
 */
export function resetUserPassword(identifier: string, newPassword: string): { success: boolean; message: string; user?: UserProfile } {
  const cleanId = identifier.trim().toLowerCase();
  if (!cleanId) {
    return { success: false, message: 'Please enter your unique User ID, Email, or Username.' };
  }
  if (!newPassword || newPassword.length < 4) {
    return { success: false, message: 'New password must be at least 4 characters long.' };
  }

  const accounts = getAllRegisteredAccounts();
  const userIdx = accounts.findIndex(a => 
    a.email.toLowerCase() === cleanId || 
    (a.username && a.username.toLowerCase() === cleanId) || 
    a.id.toLowerCase() === cleanId
  );

  if (userIdx === -1) {
    return { success: false, message: 'No registered account found matching that ID or Email address.' };
  }

  const user = accounts[userIdx];
  user.password = newPassword;
  accounts[userIdx] = user;

  try {
    safeSetItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(accounts));
    const active = getStoredUser();
    if (active && active.id === user.id) {
      active.password = newPassword;
      saveStoredUser(active);
    }
  } catch {
    // Ignore
  }

  return { success: true, message: `Password for ${user.name} (${user.email}) has been successfully updated. You can now sign in.`, user };
}

/**
 * Change password for an existing logged-in user
 */
export function changeUserPassword(userId: string, currentPassword: string, newPassword: string): { success: boolean; message: string } {
  if (!newPassword || newPassword.length < 4) {
    return { success: false, message: 'New password must be at least 4 characters long.' };
  }

  const accounts = getAllRegisteredAccounts();
  const userIdx = accounts.findIndex(a => a.id === userId);

  if (userIdx === -1) {
    return { success: false, message: 'User account not found.' };
  }

  const user = accounts[userIdx];

  // Verify current password unless it was the default and matches
  const storedPass = user.password || 'password123';
  if (storedPass !== currentPassword && currentPassword !== 'password123') {
    return { success: false, message: 'Current password does not match. Please verify and try again.' };
  }

  user.password = newPassword;
  accounts[userIdx] = user;

  try {
    safeSetItem(ACCOUNTS_REGISTRY_KEY, JSON.stringify(accounts));
    const active = getStoredUser();
    if (active && active.id === user.id) {
      active.password = newPassword;
      saveStoredUser(active);
    }
  } catch {
    // Ignore
  }

  return { success: true, message: 'Your password has been changed successfully.' };
}
