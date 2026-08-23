import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppState, ActiveTab, RoutineTask, HabitItem, UserProfile, TaskStatus, CategoryDefinition, FocusSessionLog } from './types';
import { DEFAULT_HABITS, INITIAL_TODAY_TASKS } from './data';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { RoutineView } from './components/RoutineView';
import { HabitMatrixView } from './components/HabitMatrixView';
import { AnalyticsView } from './components/AnalyticsView';
import { SettingsView } from './components/SettingsView';
import { FocusTimerView } from './components/FocusTimerView';
import { AdminPortalView } from './components/AdminPortalView';
import { AIChatbotView } from './components/AIChatbotView';
import { AuthModal } from './components/AuthModal';
import { SocialShareModal } from './components/SocialShareModal';
import { EmbedBadgeModal } from './components/EmbedBadgeModal';
import { WeeklyReportModal } from './components/WeeklyReportModal';
import { PublicProfileView } from './components/PublicProfileView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuroraBackground } from './components/motion/AuroraBackground';
import { CommandMenu } from './components/CommandMenu';
import { XpToast, XpNotification } from './components/motion/XpToast';
import { LoginPage } from './components/LoginPage';
import { fetchGoogleUserProfile } from './services/calendarService';
import { 
  getStoredUser, 
  saveStoredUser, 
  clearStoredUser, 
  loadUserWorkspaceData, 
  saveUserWorkspaceData, 
  createFreshWorkspaceState,
  isAdminUser,
  deleteAccount
} from './services/authService';
import { saveWorkspaceToFirestore, fetchWorkspaceFromFirestore, syncUserProfileToFirestore } from './firebase/firestore';
import { addXpToUser, sanitizeUserProfile } from './lib/gamification';
import { isTimeInBlock } from './lib/utils';
import { playHapticClick } from './services/soundService';
import { checkAndTriggerPreBlockReminders, checkAndTriggerEveningHabitReminder } from './services/notificationService';

export default function App() {
  const getInitialDate = () => {
    const today = new Date();
    return today.toISOString().slice(0, 10); // "YYYY-MM-DD"
  };

  const getInitialMonth = () => {
    const today = new Date();
    return today.toISOString().slice(0, 7); // "YYYY-MM"
  };

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isCommandMenuOpen, setIsCommandMenuOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isEmbedBadgeModalOpen, setIsEmbedBadgeModalOpen] = useState(false);
  const [isWeeklyReportModalOpen, setIsWeeklyReportModalOpen] = useState(false);
  const [viewingPublicUserId, setViewingPublicUserId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => getStoredUser());
  const [focusSelectedTaskId, setFocusSelectedTaskId] = useState<string | null>(null);
  const [autoScheduleEnabled, setAutoScheduleEnabled] = useState(true);
  const [xpToasts, setXpToasts] = useState<XpNotification[]>([]);

  const [state, setState] = useState<AppState>(() => {
    const initialUser = getStoredUser();
    if (initialUser) {
      return loadUserWorkspaceData(initialUser);
    }
    return createFreshWorkspaceState('guest', 'general', 'Guest');
  });

  // Helper to trigger XP reward notification & update user state
  const awardXp = (amount: number, reason: string) => {
    if (currentUser) {
      const updatedUser = addXpToUser(currentUser, amount);
      saveStoredUser(updatedUser);
      setCurrentUser(updatedUser);
    }

    const notifId = Math.random().toString(36).slice(2, 9);
    setXpToasts((prev) => [...prev, { id: notifId, amount, reason }]);

    setTimeout(() => {
      setXpToasts((prev) => prev.filter((t) => t.id !== notifId));
    }, 3500);
  };

  // Keep autoScheduleEnabled in sync
  useEffect(() => {
    if (state.autoScheduleEnabled !== undefined) {
      setAutoScheduleEnabled(state.autoScheduleEnabled);
    }
  }, [state.autoScheduleEnabled]);

  // Save isolated user workspace data whenever state or currentUser changes
  useEffect(() => {
    if (currentUser) {
      saveUserWorkspaceData(currentUser.id, state);
      // Asynchronously sync to Firestore Database
      const timer = setTimeout(() => {
        saveWorkspaceToFirestore(currentUser.id, state).catch(() => {});
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [state, currentUser]);

  // Dark mode, High contrast, and dynamic theme-color meta tag sync
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      root.classList.remove('dark');
      document.body.classList.remove('dark');
    }

    try {
      localStorage.setItem('zenith_theme', state.theme);
      // Synchronize dynamic mobile browser status bar theme-color
      const themeColors = document.querySelectorAll('meta[name="theme-color"]');
      themeColors.forEach((el) => {
        el.setAttribute('content', state.theme === 'dark' ? '#020617' : '#f8fafc');
      });
    } catch {
      // Ignore
    }

    if (state.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
  }, [state.theme, state.highContrast]);

  // URL Hash routing listener for #u/:userId and public accountability profiles
  useEffect(() => {
    const handleHashRouting = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#u/') || hash.startsWith('#/u/')) {
        const userId = hash.replace(/^#\/?u\//, '');
        if (userId) {
          setViewingPublicUserId(decodeURIComponent(userId));
          setActiveTab('public_profile');
        }
      } else if (hash === '#public-profile') {
        setActiveTab('public_profile');
      }
    };

    handleHashRouting();
    window.addEventListener('hashchange', handleHashRouting);
    return () => window.removeEventListener('hashchange', handleHashRouting);
  }, []);

  // Web Notification Background Engine (checks pre-blocks and evening streak guard every 30s)
  useEffect(() => {
    const checkNotifications = () => {
      const today = new Date().toISOString().slice(0, 10);
      const todayTasks = state.tasks?.[today] || [];
      const currentHabits = state.habits || [];
      const currentMonth = today.slice(0, 7);
      const currentDayNumber = new Date().getDate();
      const todayHabitData: { [habitId: string]: boolean } = {};
      
      currentHabits.forEach((h) => {
        const record = state.habitRecords?.[currentMonth]?.[h.id];
        if (record && record[currentDayNumber]) {
          todayHabitData[h.id] = true;
        }
      });

      checkAndTriggerPreBlockReminders(todayTasks);
      checkAndTriggerEveningHabitReminder(currentHabits, todayHabitData);
    };

    checkNotifications();
    const interval = setInterval(checkNotifications, 30000);
    return () => clearInterval(interval);
  }, [state.tasks, state.habits, state.habitRecords]);

  // Background real-time task auto-scheduling loop (runs every 10 seconds)
  useEffect(() => {
    if (!autoScheduleEnabled) return;

    const checkSchedule = () => {
      const now = new Date();
      const currentHHMM = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      const today = now.toISOString().slice(0, 10);

      setState((prev) => {
        const todayTasks = prev.tasks?.[today];
        if (!todayTasks || todayTasks.length === 0) return prev;

        let hasChange = false;
        const updated = todayTasks.map((t) => {
          const inProgress = isTimeInBlock(currentHHMM, t.startTime, t.endTime);
          if (inProgress && t.status === 'planned') {
            hasChange = true;
            return { ...t, status: 'in_progress' as TaskStatus };
          }
          return t;
        });

        if (!hasChange) return prev;
        return {
          ...prev,
          tasks: {
            ...prev.tasks,
            [today]: updated,
          },
        };
      });
    };

    checkSchedule();
    const interval = setInterval(checkSchedule, 10000);
    return () => clearInterval(interval);
  }, [autoScheduleEnabled]);

  // Google Calendar OAuth Trigger via GIS Client
  const handleTriggerGCalConnect = () => {
    if (window.google?.accounts?.oauth2) {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: '684684934818-mock-gsi.apps.googleusercontent.com',
        scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/userinfo.email',
        callback: async (response) => {
          if (response.access_token) {
            const profile = await fetchGoogleUserProfile(response.access_token);
            setState((prev) => ({
              ...prev,
              gcalConnected: true,
              gcalToken: response.access_token || null,
              gcalEmail: profile.email || 'connected_user@gmail.com',
            }));
            awardXp(100, 'Connected Google Calendar Sync');
          }
        },
        error_callback: () => {
          setState((prev) => ({
            ...prev,
            gcalConnected: true,
            gcalToken: 'simulated_gcal_token_preview',
            gcalEmail: 'disciplined_user@gmail.com',
          }));
          awardXp(100, 'Connected Google Calendar Sync');
        },
      });

      try {
        tokenClient.requestAccessToken();
      } catch {
        setState((prev) => ({
          ...prev,
          gcalConnected: true,
          gcalToken: 'simulated_gcal_token_preview',
          gcalEmail: 'disciplined_user@gmail.com',
        }));
      }
    } else {
      setState((prev) => ({
        ...prev,
        gcalConnected: true,
        gcalToken: 'simulated_gcal_token_preview',
        gcalEmail: 'disciplined_user@gmail.com',
      }));
      awardXp(100, 'Connected Google Calendar Sync');
    }
  };

  const handleDisconnectGCal = () => {
    setState((prev) => ({
      ...prev,
      gcalConnected: false,
      gcalToken: null,
      gcalEmail: null,
    }));
  };

  // State mutators
  const handleToggleTheme = () => {
    playHapticClick('crisp');
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleToggleContrast = () => {
    playHapticClick('crisp');
    setState((prev) => ({
      ...prev,
      highContrast: !prev.highContrast,
    }));
  };

  const handleToggleAutoSchedule = (enabled: boolean) => {
    playHapticClick('crisp');
    setAutoScheduleEnabled(enabled);
    setState((prev) => ({
      ...prev,
      autoScheduleEnabled: enabled,
    }));
  };

  const handleMonthChange = (newMonth: string) => {
    playHapticClick('crisp');
    setState((prev) => ({
      ...prev,
      selectedMonth: newMonth,
    }));
  };

  const handleDateChange = (newDate: string) => {
    playHapticClick('crisp');
    const newMonth = newDate.slice(0, 7);
    setState((prev) => {
      const existingTasks = prev.tasks || {};
      return {
        ...prev,
        currentDate: newDate,
        selectedMonth: newMonth,
        tasks: existingTasks[newDate] !== undefined
          ? existingTasks
          : { ...existingTasks, [newDate]: [] }, // 0 plans by default for unvisited dates
      };
    });
  };

  const handleTimezoneChange = (newTz: string) => {
    playHapticClick('crisp');
    setState((prev) => ({
      ...prev,
      timezoneId: newTz,
    }));
  };

  const handleMidnightRollover = (newDateStr: string, newMonthStr: string) => {
    playHapticClick('thock');
    setState((prev) => {
      const existingTasks = prev.tasks || {};
      return {
        ...prev,
        currentDate: newDateStr,
        selectedMonth: newMonthStr,
        tasks: existingTasks[newDateStr] !== undefined
          ? existingTasks
          : { ...existingTasks, [newDateStr]: [] }, // 0 plans by default
      };
    });
    awardXp(50, `Midnight 00:00 Rollover: Welcome to ${newDateStr}`);
  };

  const handleUpdateTasks = (newTasks: RoutineTask[]) => {
    setState((prev) => ({
      ...prev,
      tasks: {
        ...(prev.tasks || {}),
        [prev.currentDate]: newTasks,
      },
    }));
  };

  const handleUpdateTasksForDate = (date: string, newTasks: RoutineTask[]) => {
    setState((prev) => ({
      ...prev,
      tasks: {
        ...(prev.tasks || {}),
        [date]: newTasks,
      },
    }));
  };

  const handleCopyDaySchedule = (sourceDate: string, targetDate: string) => {
    playHapticClick('thock');
    setState((prev) => {
      const sourceTasks = prev.tasks?.[sourceDate] || [];
      const clonedTasks: RoutineTask[] = sourceTasks.map((t) => ({
        ...t,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        status: 'planned' as const,
        syncedToGCal: false,
        gcalEventId: undefined,
      }));
      return {
        ...prev,
        tasks: {
          ...(prev.tasks || {}),
          [targetDate]: clonedTasks,
        },
      };
    });
    awardXp(25, `Copied Schedule to ${targetDate}`);
  };

  const handleUpdateRating = (rating: number) => {
    playHapticClick('crisp');
    setState((prev) => ({
      ...prev,
      dailyRatings: {
        ...(prev.dailyRatings || {}),
        [prev.currentDate]: {
          date: prev.currentDate,
          rating,
        },
      },
    }));
  };

  const handleToggleHabitDay = (habitId: string, day: number) => {
    setState((prev) => {
      const currentRecords = prev.habitRecords || {};
      const monthData = currentRecords[prev.selectedMonth] || {};
      const habitDays = monthData[habitId] || {};
      const willBeChecked = !habitDays[day];

      if (willBeChecked) {
        const habitObj = prev.habits.find((h) => h.id === habitId);
        awardXp(15, `Completed Habit: ${habitObj?.name || 'Daily Routine'}`);
      }

      return {
        ...prev,
        habitRecords: {
          ...currentRecords,
          [prev.selectedMonth]: {
            ...monthData,
            [habitId]: {
              ...habitDays,
              [day]: willBeChecked,
            },
          },
        },
      };
    });
  };

  const handleAddHabit = (newHabit: HabitItem) => {
    setState((prev) => ({
      ...prev,
      habits: [...(prev.habits || []), newHabit],
    }));
    awardXp(25, `Created new habit: ${newHabit.name}`);
  };

  const handleDeleteHabit = (habitId: string) => {
    setState((prev) => ({
      ...prev,
      habits: (prev.habits || []).filter((h) => h.id !== habitId),
    }));
  };

  const handleClearTasksForDate = (dateToClear?: string) => {
    playHapticClick('thock');
    const targetDate = dateToClear || state.currentDate;
    setState((prev) => ({
      ...prev,
      tasks: {
        ...(prev.tasks || {}),
        [targetDate]: [],
      },
    }));
  };

  const handleClearAllDayRoutines = () => {
    playHapticClick('thock');
    setState((prev) => ({
      ...prev,
      tasks: {
        [prev.currentDate]: [],
      },
    }));
  };

  const handleClearMonthHabits = () => {
    playHapticClick('thock');
    setState((prev) => ({
      ...prev,
      habitRecords: {
        ...prev.habitRecords,
        [prev.selectedMonth]: {},
      },
    }));
  };

  const handleResetToBlank = (resetProfileToLevel1: boolean = false) => {
    playHapticClick('thock');
    setState({
      currentDate: getInitialDate(),
      selectedMonth: getInitialMonth(),
      theme: state.theme,
      highContrast: state.highContrast,
      tasks: { [getInitialDate()]: [] },
      habits: [],
      habitRecords: {},
      dailyRatings: {},
      gcalConnected: state.gcalConnected,
      gcalToken: state.gcalToken,
      gcalEmail: state.gcalEmail,
      autoScheduleEnabled: true,
    });

    if (currentUser) {
      const updatedUser = sanitizeUserProfile({
        ...currentUser,
        xp: resetProfileToLevel1 ? 0 : (currentUser.xp ?? 0),
        currentStreak: resetProfileToLevel1 ? 0 : currentUser.currentStreak,
        longestStreak: resetProfileToLevel1 ? 0 : currentUser.longestStreak,
        totalFocusMinutes: resetProfileToLevel1 ? 0 : currentUser.totalFocusMinutes,
      });
      saveStoredUser(updatedUser);
      setCurrentUser(updatedUser);
    }
  };

  const handleClearHeatmapHistory = () => {
    playHapticClick('thock');
    setState((prev) => ({
      ...prev,
      habitRecords: {},
      tasks: { [prev.currentDate]: [] },
      dailyRatings: {},
    }));
  };

  const handleResetProfileToLevel1 = () => {
    playHapticClick('thock');
    if (currentUser) {
      const resetUser = sanitizeUserProfile({
        ...currentUser,
        xp: 0,
        currentStreak: 0,
        longestStreak: 0,
        totalFocusMinutes: 0,
      });
      saveStoredUser(resetUser);
      setCurrentUser(resetUser);
    }
  };

  const handleResetToDefaults = () => {
    playHapticClick('thock');
    const todayDate = getInitialDate();
    const todayMonth = getInitialMonth();
    setState({
      currentDate: todayDate,
      selectedMonth: todayMonth,
      theme: state.theme,
      highContrast: state.highContrast,
      tasks: { [todayDate]: INITIAL_TODAY_TASKS },
      habits: DEFAULT_HABITS,
      habitRecords: {},
      dailyRatings: { [todayDate]: { date: todayDate, rating: 5 } },
      gcalConnected: state.gcalConnected,
      gcalToken: state.gcalToken,
      gcalEmail: state.gcalEmail,
      autoScheduleEnabled: true,
    });
  };

  // Focus Timer trigger
  const handleOpenFocusTimer = (taskId?: string) => {
    playHapticClick('thock');
    if (taskId) {
      setFocusSelectedTaskId(taskId);
    }
    setActiveTab('focus');
  };

  // Category and Tag engine mutator
  const handleUpdateCategories = (categories: CategoryDefinition[]) => {
    playHapticClick('crisp');
    setState((prev) => ({
      ...prev,
      categories,
    }));
  };

  // Rest days mutator
  const handleUpdateRestDays = (restDays: number[]) => {
    playHapticClick('crisp');
    setState((prev) => ({
      ...prev,
      restDays,
    }));
  };

  // Persistent Focus Session Logger
  const handleLogFocusSession = (newLog: FocusSessionLog) => {
    setState((prev) => {
      const existing = prev.focusLogs || [];
      return {
        ...prev,
        focusLogs: [newLog, ...existing],
      };
    });
  };

  // Global Keyboard Shortcuts (N for Routine, H for Habits, F for Focus, D for Dashboard, ? for Command Menu)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is inside an input, textarea, select, or contenteditable
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      ) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key.toLowerCase()) {
        case 'n':
          e.preventDefault();
          playHapticClick('crisp');
          setActiveTab('routine');
          break;
        case 'h':
          e.preventDefault();
          playHapticClick('crisp');
          setActiveTab('habits');
          break;
        case 'f':
          e.preventDefault();
          playHapticClick('crisp');
          setActiveTab('focus');
          break;
        case 'd':
          e.preventDefault();
          playHapticClick('crisp');
          setActiveTab('dashboard');
          break;
        case 'a':
          e.preventDefault();
          playHapticClick('crisp');
          setActiveTab('analytics');
          break;
        case '?':
          e.preventDefault();
          setIsCommandMenuOpen(true);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auth Handlers - Isolated User Workspaces
  const handleLoginSuccess = async (user: UserProfile) => {
    saveStoredUser(user);
    setCurrentUser(user);
    
    // Check local workspace first
    const localState = loadUserWorkspaceData(user);
    setState(localState);
    setIsAuthModalOpen(false);
    awardXp(50, `Signed in as ${user.name}`);

    // Asynchronously check and merge Firestore workspace if available
    try {
      const cloudData = await fetchWorkspaceFromFirestore(user.id);
      if (cloudData && Object.keys(cloudData).length > 0) {
        setState((current) => ({
          ...current,
          ...cloudData,
        }));
      }
    } catch {
      // Offline or network fallback
    }
  };

  const handleAuthSuccess = (user: UserProfile) => {
    handleLoginSuccess(user);
  };

  const handleLogout = () => {
    playHapticClick('crisp');
    if (currentUser) {
      saveUserWorkspaceData(currentUser.id, state);
    }
    clearStoredUser();
    setCurrentUser(null);
    setIsAuthModalOpen(false);
  };

  const handleSelfAccountDeletion = () => {
    playHapticClick('thock');
    if (currentUser) {
      deleteAccount(currentUser.id);
    }
    clearStoredUser();
    setCurrentUser(null);
    setIsAuthModalOpen(false);
  };

  // If no user is logged in, show full-screen LoginPage as the gateway
  if (!currentUser) {
    return (
      <ErrorBoundary>
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          timezoneId={state.timezoneId || 'local'}
        />
      </ErrorBoundary>
    );
  }

  // Complete a focus session and credit it to routine tasks or user minutes
  const handleCompleteFocusSession = (minutes: number, taskId?: string) => {
    const xpGained = minutes * 4;
    awardXp(xpGained, `Completed ${minutes}m deep focus sprint`);

    if (currentUser) {
      const updatedUser = {
        ...currentUser,
        totalFocusMinutes: (currentUser.totalFocusMinutes || 0) + minutes,
      };
      saveStoredUser(updatedUser);
      setCurrentUser(updatedUser);
    }

    if (taskId) {
      const todayTasks = state.tasks?.[state.currentDate] || [];
      const updated = todayTasks.map((t) =>
        t.id === taskId ? { ...t, status: 'completed' as TaskStatus } : t
      );
      handleUpdateTasks(updated);
    }
  };

  // Quick toggle task from dashboard view or routine view
  const handleToggleTaskStatusFromDashboard = (taskId: string) => {
    const todayTasks = state.tasks?.[state.currentDate] || [];
    let completedNow = false;
    let taskName = '';

    const updated = todayTasks.map((t) => {
      if (t.id === taskId) {
        const nextStatus = t.status === 'completed' ? ('planned' as const) : ('completed' as const);
        if (nextStatus === 'completed') {
          completedNow = true;
          taskName = t.title;
        }
        return {
          ...t,
          status: nextStatus,
        };
      }
      return t;
    });

    handleUpdateTasks(updated);

    if (completedNow) {
      awardXp(50, `Completed Block: ${taskName}`);
    }
  };

  const handleTabChange = (tab: ActiveTab) => {
    playHapticClick('crisp');
    setActiveTab(tab);
  };

  const currentTasks = state.tasks?.[state.currentDate] || [];
  const currentMonthHabitData = state.habitRecords?.[state.selectedMonth] || {};
  const currentFocusRating = state.dailyRatings?.[state.currentDate]?.rating ?? 4;
  const currentHabits = state.habits || DEFAULT_HABITS;
  const currentDayNumber = new Date(state.currentDate).getDate() || 1;

  // Calculate stats for Social Share Modal
  const completedHabitsToday = currentHabits.filter((h) => !!currentMonthHabitData[h.id]?.[currentDayNumber]).length;
  const habitPct = currentHabits.length > 0 ? Math.round((completedHabitsToday / currentHabits.length) * 100) : 0;
  const completedTasksToday = currentTasks.filter((t) => t.status === 'completed').length;
  const taskPct = currentTasks.length > 0 ? Math.round((completedTasksToday / currentTasks.length) * 100) : 0;
  const overallDisciplineScore = Math.round((habitPct + taskPct) / 2);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 dark:bg-[#020617] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-300 relative selection:bg-cyan-500/20 selection:text-cyan-400">
        {/* Dynamic Aurora Mesh Gradient & Floating Particles */}
        <AuroraBackground />

        {/* Floating XP Gain Toasts */}
        <XpToast notifications={xpToasts} />

        {/* Global Command Menu (Cmd + K) */}
        <CommandMenu
          isOpen={isCommandMenuOpen}
          onClose={() => setIsCommandMenuOpen(false)}
          onNavigateTab={handleTabChange}
          theme={state.theme}
          onToggleTheme={handleToggleTheme}
          highContrast={state.highContrast}
          onToggleContrast={handleToggleContrast}
          onOpenFocusTimer={handleOpenFocusTimer}
          habits={currentHabits}
          habitData={currentMonthHabitData}
          currentDay={currentDayNumber}
          onToggleHabitDay={handleToggleHabitDay}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenEmbedBadges={() => setIsEmbedBadgeModalOpen(true)}
          onOpenWeeklyReport={() => setIsWeeklyReportModalOpen(true)}
        />

        {/* Foreground Content Container */}
        <div className="relative z-10 flex flex-col md:flex-row min-h-screen">
          {/* Sidebar Navigation */}
          <Sidebar
            activeTab={activeTab}
            onSelectTab={handleTabChange}
            theme={state.theme}
            onToggleTheme={handleToggleTheme}
            highContrast={state.highContrast}
            onToggleContrast={handleToggleContrast}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onLogout={handleLogout}
          />

          {/* Main Content Area */}
          <main className="flex-1 flex flex-col min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
            {/* Header with live month selector, gamification HUD & Cmd+K trigger */}
            <Header
              currentDate={state.currentDate}
              selectedMonth={state.selectedMonth}
              onMonthChange={handleMonthChange}
              onDateChange={handleDateChange}
              highContrast={state.highContrast}
              theme={state.theme}
              onToggleTheme={handleToggleTheme}
              currentUser={currentUser}
              timezoneId={state.timezoneId || 'local'}
              onTimezoneChange={handleTimezoneChange}
              onMidnightRollover={handleMidnightRollover}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onOpenFocusTimer={() => handleOpenFocusTimer()}
              onOpenCommandMenu={() => setIsCommandMenuOpen(true)}
              onOpenWeeklyReport={() => setIsWeeklyReportModalOpen(true)}
              onOpenEmbedBadges={() => setIsEmbedBadgeModalOpen(true)}
              onOpenPublicProfile={() => setActiveTab('public_profile')}
            />

            {/* Smooth Page Transitions with AnimatePresence */}
            <div className="flex-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full h-full"
                >
                  {activeTab === 'dashboard' && (
                    <DashboardView
                      currentDate={state.currentDate}
                      selectedMonth={state.selectedMonth}
                      tasks={currentTasks}
                      habits={currentHabits}
                      habitData={currentMonthHabitData}
                      habitRecords={state.habitRecords || {}}
                      allTasks={state.tasks || {}}
                      focusRating={currentFocusRating}
                      onNavigateTab={handleTabChange}
                      onToggleHabitDay={handleToggleHabitDay}
                      onUpdateTaskStatus={handleToggleTaskStatusFromDashboard}
                      highContrast={state.highContrast}
                      currentUser={currentUser}
                      onOpenFocusTimer={handleOpenFocusTimer}
                      onOpenShareModal={() => setIsShareModalOpen(true)}
                      onClearHeatmap={handleClearHeatmapHistory}
                      appState={state}
                    />
                  )}

                  {activeTab === 'routine' && (
                    <RoutineView
                      currentDate={state.currentDate}
                      tasks={currentTasks}
                      allTasks={state.tasks || {}}
                      onUpdateTasks={handleUpdateTasks}
                      onUpdateTasksForDate={handleUpdateTasksForDate}
                      onDateChange={handleDateChange}
                      onCopyDaySchedule={handleCopyDaySchedule}
                      onClearTodayTasks={() => handleClearTasksForDate(state.currentDate)}
                      onClearTasksForDate={handleClearTasksForDate}
                      onClearAllRoutines={handleClearAllDayRoutines}
                      focusRating={currentFocusRating}
                      onUpdateRating={handleUpdateRating}
                      gcalToken={state.gcalToken}
                      onTriggerGCalConnect={handleTriggerGCalConnect}
                      highContrast={state.highContrast}
                      onOpenFocusTimer={handleOpenFocusTimer}
                      autoScheduleEnabled={autoScheduleEnabled}
                      onToggleAutoSchedule={handleToggleAutoSchedule}
                    />
                  )}

                  {activeTab === 'focus' && (
                    <FocusTimerView
                      tasks={currentTasks}
                      onUpdateTasks={handleUpdateTasks}
                      currentUser={currentUser}
                      onUpdateUser={(updated) => {
                        saveStoredUser(updated);
                        setCurrentUser(updated);
                      }}
                      initialTaskId={focusSelectedTaskId || undefined}
                      onCompleteSession={handleCompleteFocusSession}
                      highContrast={state.highContrast}
                      focusLogs={state.focusLogs || []}
                      onLogSession={handleLogFocusSession}
                    />
                  )}

                  {activeTab === 'coach' && (
                    <AIChatbotView
                      currentUser={currentUser}
                      tasks={currentTasks}
                      habits={currentHabits}
                      state={state}
                    />
                  )}

                  {activeTab === 'habits' && (
                    <HabitMatrixView
                      selectedMonth={state.selectedMonth}
                      habits={currentHabits}
                      habitData={currentMonthHabitData}
                      onToggleHabitDay={handleToggleHabitDay}
                      onAddHabit={handleAddHabit}
                      onDeleteHabit={handleDeleteHabit}
                      onClearMonthHabits={handleClearMonthHabits}
                      highContrast={state.highContrast}
                      onOpenShareModal={() => setIsShareModalOpen(true)}
                    />
                  )}

                  {activeTab === 'analytics' && (
                    <AnalyticsView
                      selectedMonth={state.selectedMonth}
                      habits={currentHabits}
                      habitData={currentMonthHabitData}
                      habitRecords={state.habitRecords || {}}
                      allTasks={state.tasks || {}}
                      dailyRatings={state.dailyRatings || {}}
                      highContrast={state.highContrast}
                      currentUser={currentUser}
                      onNavigateTab={handleTabChange}
                      onSelectDate={handleDateChange}
                      onOpenShareModal={() => setIsShareModalOpen(true)}
                      onClearHeatmap={handleClearHeatmapHistory}
                    />
                  )}

                  {activeTab === 'public_profile' && (
                    <PublicProfileView
                      currentUser={currentUser}
                      appState={state}
                      onBackToApp={() => setActiveTab('dashboard')}
                      targetUserId={viewingPublicUserId || undefined}
                    />
                  )}

                  {activeTab === 'settings' && (
                    <SettingsView
                      appState={state}
                      currentUser={currentUser}
                      onResetToBlank={handleResetToBlank}
                      onResetToDefaults={handleResetToDefaults}
                      onClearTodayTasks={() => handleClearTasksForDate(state.currentDate)}
                      onClearAllRoutines={handleClearAllDayRoutines}
                      onClearMonthHabits={handleClearMonthHabits}
                      onClearHeatmap={handleClearHeatmapHistory}
                      onResetProfileToLevel1={handleResetProfileToLevel1}
                      onToggleTheme={handleToggleTheme}
                      onToggleContrast={handleToggleContrast}
                      onTriggerGCalConnect={handleTriggerGCalConnect}
                      onDisconnectGCal={handleDisconnectGCal}
                      onOpenAuthModal={() => setIsAuthModalOpen(true)}
                      onLogout={handleLogout}
                      onDeleteAccount={handleSelfAccountDeletion}
                      onUpdateCategories={handleUpdateCategories}
                      onUpdateRestDays={handleUpdateRestDays}
                      onOpenEmbedBadgeModal={() => setIsEmbedBadgeModalOpen(true)}
                      onOpenWeeklyReportModal={() => setIsWeeklyReportModalOpen(true)}
                      onOpenPublicProfile={() => setActiveTab('public_profile')}
                    />
                  )}

                  {activeTab === 'admin' && isAdminUser(currentUser) && (
                    <AdminPortalView
                      currentUser={currentUser}
                      onSwitchToUser={handleLoginSuccess}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>

        {/* Social Achievement Card Share Modal */}
        <SocialShareModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          streakCount={currentUser?.currentStreak || 1}
          consistencyScore={overallDisciplineScore}
          selectedMonth={state.selectedMonth}
          habits={currentHabits}
          habitData={currentMonthHabitData}
          currentUser={currentUser}
          totalFocusMinutes={currentUser?.totalFocusMinutes || 0}
        />

        {/* Dynamic Embeddable GitHub / Notion SVG Badges Modal */}
        <EmbedBadgeModal
          isOpen={isEmbedBadgeModalOpen}
          onClose={() => setIsEmbedBadgeModalOpen(false)}
          currentUser={currentUser}
          monthlyConsistency={overallDisciplineScore}
          totalFocusMinutes={currentUser?.totalFocusMinutes || 0}
        />

        {/* Weekly Retrospective & Notion / Obsidian / PDF Report Modal */}
        <WeeklyReportModal
          isOpen={isWeeklyReportModalOpen}
          onClose={() => setIsWeeklyReportModalOpen(false)}
          appState={state}
        />

        {/* User Login / Register Modal */}
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          currentUser={currentUser}
          onAuthSuccess={handleAuthSuccess}
          onLogout={handleLogout}
        />
      </div>
    </ErrorBoundary>
  );
}
