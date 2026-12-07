import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AppState, ActiveTab, RoutineTask, HabitItem, UserProfile, TaskStatus, CategoryDefinition, FocusSessionLog, HabitCompletionState, DayHabitState, NightlyRetrospective, DeskpadTask } from './types';
import { DEFAULT_HABITS } from './data';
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
import { WeeklyReportModal } from './components/WeeklyReportModal';
import { PublicProfileView } from './components/PublicProfileView';
import { AndroidInstallModal } from './components/AndroidInstallModal';
import { BottomNav } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuroraBackground } from './components/motion/AuroraBackground';
import { CommandMenu } from './components/CommandMenu';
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
  deleteAccount,
  sanitizeUserProfile
} from './services/authService';
import { saveWorkspaceToFirestore, fetchWorkspaceFromFirestore, syncUserProfileToFirestore } from './firebase/firestore';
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
  const [isWeeklyReportModalOpen, setIsWeeklyReportModalOpen] = useState(false);
  const [isAndroidInstallModalOpen, setIsAndroidInstallModalOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [viewingPublicUserId, setViewingPublicUserId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => getStoredUser());
  const [focusSelectedTaskId, setFocusSelectedTaskId] = useState<string | null>(null);
  const [autoScheduleEnabled, setAutoScheduleEnabled] = useState(true);

  const [state, setState] = useState<AppState>(() => {
    const initialUser = getStoredUser();
    if (initialUser) {
      return loadUserWorkspaceData(initialUser);
    }
    return createFreshWorkspaceState('guest', 'general', 'Guest');
  });

  // Check standalone display mode and register PWA install prompt for Android
  useEffect(() => {
    const checkStandalone = () => {
      const isStandaloneMode = 
        window.matchMedia('(display-mode: standalone)').matches || 
        (window.navigator as any).standalone === true;
      setIsStandalone(Boolean(isStandaloneMode));
    };

    checkStandalone();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleTriggerInstall = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const choiceResult = await deferredPrompt.userChoice;
        if (choiceResult && choiceResult.outcome === 'accepted') {
          setIsAndroidInstallModalOpen(false);
        }
        setDeferredPrompt(null);
      } catch (err) {
        console.warn('Install prompt note:', err);
      }
    } else {
      setIsAndroidInstallModalOpen(true);
    }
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
          }
        },
        error_callback: () => {
          setState((prev) => ({
            ...prev,
            gcalConnected: true,
            gcalToken: 'simulated_gcal_token_preview',
            gcalEmail: 'disciplined_user@gmail.com',
          }));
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
      const currentVal = habitDays[day];

      let nextVal: HabitCompletionState;

      if (!currentVal) {
        // Step 1: Full Completion
        nextVal = 'full';
      } else if (currentVal === true || currentVal === 'full') {
        // Step 2: "No-Zero" Micro-Action (Streak protected)
        nextVal = 'no_zero';
      } else {
        // Step 3: Unchecked
        nextVal = false;
      }

      return {
        ...prev,
        habitRecords: {
          ...currentRecords,
          [prev.selectedMonth]: {
            ...monthData,
            [habitId]: {
              ...habitDays,
              [day]: nextVal,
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

  const handleSaveRetrospective = (retro: NightlyRetrospective) => {
    setState((prev) => ({
      ...prev,
      retrospectives: {
        ...(prev.retrospectives || {}),
        [retro.date]: retro,
      },
    }));
  };

  const handleSaveDeskpadTasks = (tasksList: DeskpadTask[]) => {
    setState((prev) => ({
      ...prev,
      deskpadTasks: {
        ...(prev.deskpadTasks || {}),
        [prev.currentDate]: tasksList,
      },
    }));
  };

  const handleResetToBlank = () => {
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

    const updated = todayTasks.map((t) => {
      if (t.id === taskId) {
        const nextStatus = t.status === 'completed' ? ('planned' as const) : ('completed' as const);
        return {
          ...t,
          status: nextStatus,
        };
      }
      return t;
    });

    handleUpdateTasks(updated);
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
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans transition-colors duration-200 relative">
        {/* Subtle Editorial Atmospheric Warmth */}
        <AuroraBackground />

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
          onOpenWeeklyReport={() => setIsWeeklyReportModalOpen(true)}
          onOpenAndroidInstallModal={() => setIsAndroidInstallModalOpen(true)}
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
            onOpenAndroidInstallModal={() => setIsAndroidInstallModalOpen(true)}
          />

          {/* Main Content Area */}
          <main className="flex-1 flex flex-col min-w-0 px-6 py-7 sm:px-10 sm:py-10 lg:px-14 lg:py-12 pb-28 md:pb-12 space-y-10 max-w-7xl mx-auto w-full">
            {/* Header with live month selector & Cmd+K trigger */}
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
              onOpenPublicProfile={() => setActiveTab('public_profile')}
              isPwaInstallable={Boolean(deferredPrompt)}
              onInstallPwa={handleTriggerInstall}
              onOpenAndroidInstallModal={() => setIsAndroidInstallModalOpen(true)}
            />

            {/* Smooth 144Hz Page Transitions with AnimatePresence */}
            <div className="flex-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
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
                      onUpdateTasks={handleUpdateTasks}
                      onUpdateTasksForDate={handleUpdateTasksForDate}
                      highContrast={state.highContrast}
                      currentUser={currentUser}
                      onOpenFocusTimer={handleOpenFocusTimer}
                      onOpenShareModal={() => setIsShareModalOpen(true)}
                      onClearHeatmap={handleClearHeatmapHistory}
                      appState={state}
                      retrospectives={state.retrospectives || {}}
                      onSaveRetrospective={handleSaveRetrospective}
                      deskpadTasks={state.deskpadTasks || {}}
                      onSaveDeskpadTasks={handleSaveDeskpadTasks}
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
                      appState={state}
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
                      onToggleTheme={handleToggleTheme}
                      onToggleContrast={handleToggleContrast}
                      onTriggerGCalConnect={handleTriggerGCalConnect}
                      onDisconnectGCal={handleDisconnectGCal}
                      onOpenAuthModal={() => setIsAuthModalOpen(true)}
                      onLogout={handleLogout}
                      onDeleteAccount={handleSelfAccountDeletion}
                      onUpdateCategories={handleUpdateCategories}
                      onUpdateRestDays={handleUpdateRestDays}
                      onOpenWeeklyReportModal={() => setIsWeeklyReportModalOpen(true)}
                      onOpenPublicProfile={() => setActiveTab('public_profile')}
                      onOpenAndroidInstallModal={() => setIsAndroidInstallModalOpen(true)}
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

        {/* Mobile Dedicated Bottom Navigation Bar for 144Hz Touch Screens */}
        <BottomNav
          activeTab={activeTab}
          onSelectTab={handleTabChange}
          highContrast={state.highContrast}
        />

        {/* Android PWA / APK Download & Installation Modal */}
        <AndroidInstallModal
          isOpen={isAndroidInstallModalOpen}
          onClose={() => setIsAndroidInstallModalOpen(false)}
          deferredPrompt={deferredPrompt}
          onTriggerInstall={handleTriggerInstall}
          isStandalone={isStandalone}
        />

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
