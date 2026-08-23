import React, { useState } from 'react';
import { AppState, UserProfile, CategoryDefinition } from '../types';
import { 
  Download, 
  RotateCcw, 
  Calendar, 
  ShieldCheck, 
  Check, 
  FileJson, 
  FileSpreadsheet, 
  Trash2,
  AlertTriangle,
  Sun,
  Moon,
  Contrast,
  ExternalLink,
  Shield,
  Sparkles,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Tag,
  Plus,
  Coffee,
  HeartHandshake,
  Bell,
  BellRing,
  Globe,
  Github,
  BarChart3,
  Flame,
  Copy
} from 'lucide-react';
import { changeUserPassword, isAdminUser } from '../services/authService';
import { DEFAULT_CATEGORIES } from '../data';
import { 
  getNotificationPermission, 
  requestNotificationPermission, 
  getNotificationSettings, 
  saveNotificationSettings, 
  sendTestNotification, 
  NotificationSettings,
  isNotificationSupported
} from '../services/notificationService';
import { playHapticClick } from '../services/soundService';

interface SettingsViewProps {
  appState: AppState;
  currentUser?: UserProfile | null;
  onResetToBlank: (resetProfileToLevel1?: boolean) => void;
  onResetToDefaults: () => void;
  onClearTodayTasks?: () => void;
  onClearAllRoutines?: () => void;
  onClearMonthHabits?: () => void;
  onClearHeatmap?: () => void;
  onResetProfileToLevel1?: () => void;
  onToggleTheme: () => void;
  onToggleContrast: () => void;
  onTriggerGCalConnect: () => void;
  onDisconnectGCal: () => void;
  onOpenAuthModal?: () => void;
  onLogout?: () => void;
  onDeleteAccount?: () => void;
  onUpdateCategories?: (categories: CategoryDefinition[]) => void;
  onUpdateRestDays?: (restDays: number[]) => void;
  onOpenEmbedBadgeModal?: () => void;
  onOpenWeeklyReportModal?: () => void;
  onOpenPublicProfile?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  appState,
  currentUser,
  onResetToBlank,
  onResetToDefaults,
  onClearTodayTasks,
  onClearAllRoutines,
  onClearMonthHabits,
  onClearHeatmap,
  onResetProfileToLevel1,
  onToggleTheme,
  onToggleContrast,
  onTriggerGCalConnect,
  onDisconnectGCal,
  onOpenAuthModal,
  onLogout,
  onDeleteAccount,
  onUpdateCategories,
  onUpdateRestDays,
  onOpenEmbedBadgeModal,
  onOpenWeeklyReportModal,
  onOpenPublicProfile,
}) => {
  const [confirmBlankModal, setConfirmBlankModal] = useState(false);
  const [confirmDefaultsModal, setConfirmDefaultsModal] = useState(false);
  const [confirmClearTodayModal, setConfirmClearTodayModal] = useState(false);
  const [confirmClearAllRoutinesModal, setConfirmClearAllRoutinesModal] = useState(false);
  const [confirmClearHabitsModal, setConfirmClearHabitsModal] = useState(false);
  const [confirmClearHeatmapModal, setConfirmClearHeatmapModal] = useState(false);
  const [confirmResetLevelModal, setConfirmResetLevelModal] = useState(false);
  const [confirmDeleteAccountModal, setConfirmDeleteAccountModal] = useState(false);
  const [deleteAccountInput, setDeleteAccountInput] = useState('');
  const [alsoResetLevelInBlank, setAlsoResetLevelInBlank] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Web Notification State
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>(() => getNotificationSettings());
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() => getNotificationPermission());
  const [testNotifNotice, setTestNotifNotice] = useState<string | null>(null);
  const [copiedProfileUrl, setCopiedProfileUrl] = useState(false);

  const handleRequestPermission = async () => {
    playHapticClick('crisp');
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      const updated = { ...notifSettings, enabled: true };
      setNotifSettings(updated);
      saveNotificationSettings(updated);
      setTestNotifNotice('Desktop notifications enabled successfully!');
      setTimeout(() => setTestNotifNotice(null), 3000);
    }
  };

  const handleToggleNotifSetting = (key: keyof NotificationSettings) => {
    playHapticClick('crisp');
    const updated = { ...notifSettings, [key]: !notifSettings[key] };
    setNotifSettings(updated);
    saveNotificationSettings(updated);
  };

  const handleUpdateEveningTime = (time: string) => {
    const updated = { ...notifSettings, eveningReminderTime: time };
    setNotifSettings(updated);
    saveNotificationSettings(updated);
  };

  const handleSendTestNotif = async () => {
    const success = await sendTestNotification();
    if (success) {
      setTestNotifNotice('Test notification dispatched!');
    } else {
      setTestNotifNotice('Notification dispatched (or simulated in preview frame).');
    }
    setTimeout(() => setTestNotifNotice(null), 3000);
  };

  const appOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://zenithtracker.app';
  const publicProfileUrl = `${appOrigin}/#u/${encodeURIComponent(currentUser?.id || 'operator')}`;

  const handleCopyProfileUrl = () => {
    playHapticClick('crisp');
    navigator.clipboard.writeText(publicProfileUrl);
    setCopiedProfileUrl(true);
    setTimeout(() => setCopiedProfileUrl(false), 2400);
  };

  // New Category State
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#06b6d4');
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  const categories = appState.categories || DEFAULT_CATEGORIES;
  const restDays = appState.restDays || [];

  const handleToggleRestDay = (dayIndex: number) => {
    let updated: number[];
    if (restDays.includes(dayIndex)) {
      updated = restDays.filter((d) => d !== dayIndex);
    } else {
      updated = [...restDays, dayIndex];
    }
    if (onUpdateRestDays) {
      onUpdateRestDays(updated);
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const newId = `cat_${Date.now()}`;
    const newCat: CategoryDefinition = {
      id: newId,
      name: newCatName.trim(),
      color: newCatColor,
      isDefault: false,
    };
    const updated = [...categories, newCat];
    if (onUpdateCategories) {
      onUpdateCategories(updated);
    }
    setNewCatName('');
    setIsAddingCategory(false);
  };

  const handleDeleteCategory = (catId: string) => {
    const updated = categories.filter((c) => c.id !== catId);
    if (onUpdateCategories) {
      onUpdateCategories(updated);
    }
  };

  // Password Management State
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmNewPasswordInput, setConfirmNewPasswordInput] = useState('');
  const [showPassToggle, setShowPassToggle] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordNotice(null);

    if (!currentUser) return;

    if (newPasswordInput.length < 4) {
      setPasswordNotice({ type: 'error', text: 'New password must be at least 4 characters long.' });
      return;
    }

    if (newPasswordInput !== confirmNewPasswordInput) {
      setPasswordNotice({ type: 'error', text: 'New passwords do not match. Please re-type carefully.' });
      return;
    }

    setIsChangingPassword(true);
    setTimeout(() => {
      const res = changeUserPassword(currentUser.id, currentPasswordInput, newPasswordInput);
      setIsChangingPassword(false);
      if (res.success) {
        setPasswordNotice({ type: 'success', text: res.message });
        setCurrentPasswordInput('');
        setNewPasswordInput('');
        setConfirmNewPasswordInput('');
      } else {
        setPasswordNotice({ type: 'error', text: res.message });
      }
    }, 300);
  };

  // Export JSON
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appState, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `zenith-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    setExportNotice('Exported full database to JSON file successfully.');
    setTimeout(() => setExportNotice(null), 3000);
  };

  // Export CSV of Habit Check Matrix
  const handleExportCSV = () => {
    const { habits, habitRecords, selectedMonth } = appState;
    const currentMonthData = habitRecords[selectedMonth] || {};

    let csvContent = "data:text/csv;charset=utf-8,";
    // Header row
    const daysHeader = Array.from({ length: 31 }, (_, i) => `Day_${i + 1}`).join(',');
    csvContent += `Habit_Name,Category,Target_Days,${daysHeader}\n`;

    habits.forEach((h) => {
      const daysData = currentMonthData[h.id] || {};
      const daysChecks = Array.from({ length: 31 }, (_, i) => (daysData[i + 1] ? '1' : '0')).join(',');
      const row = `"${h.name}","${h.category}",${h.targetDays},${daysChecks}\n`;
      csvContent += row;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `zenith-habits-${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();

    setExportNotice(`Exported ${selectedMonth} habit matrix to CSV successfully.`);
    setTimeout(() => setExportNotice(null), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Settings & Data Management
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Control your appearance themes, export full productivity records, or sync with external calendars.
        </p>

        {exportNotice && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            {exportNotice}
          </div>
        )}
      </div>

      {/* User Account & Isolated Workspace Identity */}
      {currentUser && (
        <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-cyan-500/40 shadow-md shadow-cyan-500/10"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white font-bold text-base flex items-center justify-center shadow-md">
                  {currentUser.name[0]}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {currentUser.name}
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 uppercase tracking-wider">
                    {currentUser.accountType || currentUser.tier}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  ID: <span className="text-cyan-600 dark:text-cyan-400">{currentUser.id}</span> • {currentUser.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onOpenAuthModal && (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shadow-xs"
                >
                  Switch Profile
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-800/60 transition-colors shadow-xs"
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/80 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
              <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-semibold">Active Streak</span>
              <span className="font-bold text-orange-500 font-mono text-sm">{currentUser.currentStreak} Days</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
              <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-semibold">Total XP</span>
              <span className="font-bold text-amber-500 font-mono text-sm">{currentUser.xp || 0} XP (Lvl {currentUser.level || 1})</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
              <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-semibold">Discipline Rank</span>
              <span className="font-bold text-emerald-500 text-sm">{currentUser.rank || 'Novice'}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40">
              <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-semibold">Data Isolation</span>
              <span className="font-bold text-cyan-500 text-sm">Protected Sandbox</span>
            </div>
          </div>
        </div>
      )}

      {/* Security & Password Management (For All Users) */}
      {currentUser && (
        <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                  Security & Password
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Update your workspace password at any time. (Default initial password: <code className="font-mono text-cyan-600 dark:text-cyan-400">password123</code>)
                </p>
              </div>
            </div>
          </div>

          {passwordNotice && (
            <div className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 ${
              passwordNotice.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-300'
            }`}>
              {passwordNotice.type === 'success' ? (
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{passwordNotice.text}</span>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type={showPassToggle ? 'text' : 'password'}
                    placeholder="Current password..."
                    value={currentPasswordInput}
                    onChange={(e) => setCurrentPasswordInput(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-amber-500 font-mono transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassToggle(!showPassToggle)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  >
                    {showPassToggle ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  New Password (min 4 chars)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type={showPassToggle ? 'text' : 'password'}
                    placeholder="New password..."
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-amber-500 font-mono transition-all"
                    required
                    minLength={4}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type={showPassToggle ? 'text' : 'password'}
                    placeholder="Re-type new password..."
                    value={confirmNewPasswordInput}
                    onChange={(e) => setConfirmNewPasswordInput(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:border-amber-500 font-mono transition-all"
                    required
                    minLength={4}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="submit"
                disabled={isChangingPassword}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isChangingPassword ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <KeyRound className="w-3.5 h-3.5" />
                )}
                <span>Update Password</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Visual & Theme Preferences */}
      <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          Theme & Display
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-800/60">
                {appState.theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Appearance</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 capitalize">{appState.theme} Mode (Pastel / Sleek Slate)</p>
              </div>
            </div>
            <button
              onClick={onToggleTheme}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-700/80 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors shadow-xs"
            >
              Switch to {appState.theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 border border-purple-200/60 dark:border-purple-800/60">
                <Contrast className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">High Contrast</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {appState.highContrast ? 'Enabled for maximal legibility' : 'Standard aesthetic gradients'}
                </p>
              </div>
            </div>
            <button
              onClick={onToggleContrast}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors shadow-xs ${
                appState.highContrast 
                  ? 'bg-purple-600 text-white border-purple-600' 
                  : 'bg-white dark:bg-slate-700/80 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white'
              }`}
            >
              {appState.highContrast ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* Google Calendar Integration */}
      <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-100 dark:bg-cyan-950/80 text-cyan-600 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-800/60">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                Google Calendar Synchronization
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Automatically push time-blocked deep work and study sessions directly to your primary calendar.
              </p>
            </div>
          </div>

          <div>
            {appState.gcalConnected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> Connected
              </span>
            ) : (
              <span className="text-xs text-slate-400">Not Connected</span>
            )}
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60">
          <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
            <p className="font-medium text-slate-900 dark:text-white">
              {appState.gcalConnected 
                ? `Active Account: ${appState.gcalEmail || 'Google User'}`
                : 'Connect your Google account to enable 1-click schedule sync.'}
            </p>
            <p className="text-[11px] text-slate-500">
              Creates events with color-coded categories matching Deep Work, Study, Health, and Admin.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {appState.gcalConnected ? (
              <button
                onClick={onDisconnectGCal}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-50 dark:bg-red-950/40 hover:bg-red-100 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 transition-colors"
              >
                Disconnect
              </button>
            ) : (
              <button
                onClick={onTriggerGCalConnect}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-600 hover:to-indigo-700 text-white shadow-md shadow-cyan-500/20 transition-all flex items-center gap-2"
              >
                <Calendar className="w-3.5 h-3.5" />
                Connect Calendar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Web Push Notifications & Evening Streak Guard */}
      <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-orange-100 dark:bg-orange-950/80 text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-800/60">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                  Web Push Notifications & Streak Guard
                </h3>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  notifPermission === 'granted'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                    : notifPermission === 'denied'
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                    : 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                }`}>
                  {notifPermission === 'granted' ? 'Active / Granted' : notifPermission === 'denied' ? 'Permission Blocked' : 'Permission Required'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Receive browser alerts 5 minutes before scheduled routine blocks and get evening streak defense warnings.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {notifPermission !== 'granted' ? (
              <button
                type="button"
                onClick={handleRequestPermission}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-orange-500 hover:bg-orange-600 text-white shadow-md shadow-orange-500/20 transition-all flex items-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Enable Push Alerts</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSendTestNotif}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition-all flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                <span>Send Test Alert</span>
              </button>
            )}
          </div>
        </div>

        {testNotifNotice && (
          <div className="p-3 rounded-xl bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800/80 text-orange-800 dark:text-orange-300 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 text-orange-600 shrink-0" />
            <span>{testNotifNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {/* Pre-block reminder toggle */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">5-Min Pre-Block Alert</p>
              <p className="text-[11px] text-slate-500">Alert before task starts</p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifSetting('preBlockReminder')}
              className={`w-10 h-6 rounded-full transition-colors relative ${
                notifSettings.preBlockReminder ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                notifSettings.preBlockReminder ? 'translate-x-5' : 'translate-x-1'
              }`} />
            </button>
          </div>

          {/* Evening Streak Guard Toggle */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Evening Streak Guard</p>
              <div className="flex items-center gap-1 mt-0.5">
                <input
                  type="time"
                  value={notifSettings.eveningReminderTime || '21:00'}
                  onChange={(e) => handleUpdateEveningTime(e.target.value)}
                  className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[10px] font-mono text-slate-800 dark:text-slate-200"
                />
                <span className="text-[10px] text-slate-400">warns missed habits</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifSetting('eveningStreakGuard')}
              className={`w-10 h-6 rounded-full transition-colors relative ${
                notifSettings.eveningStreakGuard ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                notifSettings.eveningStreakGuard ? 'translate-x-5' : 'translate-x-1'
              }`} />
            </button>
          </div>

          {/* Audio Chimes */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Audio Chimes</p>
              <p className="text-[11px] text-slate-500">Procedural bell on trigger</p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifSetting('soundEnabled')}
              className={`w-10 h-6 rounded-full transition-colors relative ${
                notifSettings.soundEnabled ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                notifSettings.soundEnabled ? 'translate-x-5' : 'translate-x-1'
              }`} />
            </button>
          </div>
        </div>
      </div>

      {/* Public Vanity Profile & Dynamic GitHub Badges */}
      <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                Public Accountability & Embed Badges
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Share a privacy-anonymized vanity accountability ledger with friends or embed live streak badges in GitHub READMEs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onOpenEmbedBadgeModal && (
              <button
                type="button"
                onClick={onOpenEmbedBadgeModal}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-black text-white dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-700 shadow-sm flex items-center gap-1.5 transition-all"
              >
                <Github className="w-3.5 h-3.5 text-cyan-400" />
                <span>Get SVG Badges</span>
              </button>
            )}

            {onOpenPublicProfile && (
              <button
                type="button"
                onClick={onOpenPublicProfile}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/20 flex items-center gap-1.5 transition-all"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>View Public Profile</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">Your Public Vanity URL:</p>
            <p className="text-xs font-mono text-cyan-600 dark:text-cyan-400 break-all select-all">
              {publicProfileUrl}
            </p>
            <p className="text-[11px] text-slate-500">
              🔒 Privacy-first: Specific task notes and confidential habit titles are masked into generic warrior badges.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyProfileUrl}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all flex items-center gap-1.5 shrink-0 shadow-xs"
          >
            {copiedProfileUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied URL!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy URL</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Weekly Retrospective & Notion / Obsidian Markdown Exporter */}
      <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                Weekly Retrospective & Notion / PDF Exporter
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Generate clean, structured weekly retrospectives formatted for direct paste into Notion, Obsidian, or Print-to-PDF.
              </p>
            </div>
          </div>

          {onOpenWeeklyReportModal && (
            <button
              type="button"
              onClick={onOpenWeeklyReportModal}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-500 to-cyan-600 hover:from-indigo-600 hover:to-cyan-700 text-white shadow-md shadow-indigo-500/20 flex items-center gap-1.5 transition-all"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Launch Weekly Retrospective</span>
            </button>
          )}
        </div>
      </div>

      {/* Configurable Rest / Grace Days */}
      <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                Scheduled Rest & Streak Grace Days
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Designate planned rest days. Missed habit check-offs on scheduled grace days will not break your consecutive streak.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
            {restDays.length} Grace Days Active
          </span>
        </div>

        <div className="pt-2">
          <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
            {[
              { index: 0, name: 'Sun', full: 'Sunday' },
              { index: 1, name: 'Mon', full: 'Monday' },
              { index: 2, name: 'Tue', full: 'Tuesday' },
              { index: 3, name: 'Wed', full: 'Wednesday' },
              { index: 4, name: 'Thu', full: 'Thursday' },
              { index: 5, name: 'Fri', full: 'Friday' },
              { index: 6, name: 'Sat', full: 'Saturday' },
            ].map((day) => {
              const isSelected = restDays.includes(day.index);
              return (
                <button
                  key={day.index}
                  type="button"
                  onClick={() => handleToggleRestDay(day.index)}
                  className={`p-3 rounded-xl border text-center transition-all ${
                    isSelected
                      ? 'bg-gradient-to-br from-indigo-500 to-cyan-600 text-white border-indigo-400 shadow-md shadow-indigo-500/20'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  <span className="block text-xs font-bold">{day.name}</span>
                  <span className={`text-[10px] mt-0.5 block ${isSelected ? 'text-indigo-100 font-semibold' : 'text-slate-400'}`}>
                    {isSelected ? '🛡️ Grace' : 'Active'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Custom Category & Tag Engine */}
      <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-teal-100 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400 border border-teal-200/60 dark:border-teal-800/60">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                Custom Category & Tag Engine
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Customize tags and color coding across routine blocks, habits, and focus analytics.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAddingCategory(!isAddingCategory)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-teal-500 hover:bg-teal-600 text-white shadow-md shadow-teal-500/20 transition-all flex items-center justify-center gap-1.5 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Category</span>
          </button>
        </div>

        {isAddingCategory && (
          <form onSubmit={handleAddCategory} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  placeholder="e.g., Coding, Mindfulness, Reading"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Color Palette
                </label>
                <div className="flex items-center gap-2 flex-wrap pt-0.5">
                  {[
                    '#06b6d4', '#6366f1', '#10b981', '#f59e0b', 
                    '#ec4899', '#8b5cf6', '#14b8a6', '#f97316', '#84cc16', '#3b82f6'
                  ].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewCatColor(hex)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        newCatColor === hex ? 'scale-125 border-white shadow-md' : 'border-transparent hover:scale-110'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsAddingCategory(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-teal-500 hover:bg-teal-600 text-white shadow-sm"
              >
                Save Category
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 truncate">
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {cat.name}
                </span>
              </div>
              {!cat.isDefault && (
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                  title="Delete Category"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Export & Data Management */}
      <div className="p-6 rounded-2xl bg-white/85 dark:bg-[#0b1329]/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          Data Export & Portability
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          All data is automatically preserved in your browser's local storage. You can download complete backups at any time.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <button
            onClick={handleExportJSON}
            className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/60 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-800/60">
                <FileJson className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-cyan-500 transition-colors">
                  Export Full Data (JSON)
                </p>
                <p className="text-xs text-slate-500">Tasks, habit logs, focus ratings</p>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-400 group-hover:text-cyan-500 transition-colors" />
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/60 transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-emerald-500 transition-colors">
                  Export Monthly Matrix (CSV)
                </p>
                <p className="text-xs text-slate-500">Spreadsheet-ready 31-day table</p>
              </div>
            </div>
            <Download className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 transition-colors" />
          </button>
        </div>
      </div>

      {/* Data Management & Reset Controls */}
      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-[#0b1329]/80 border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Reset & Clear Controls
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Selectively clear daily schedule blocks, reset habit checks, or reset user level & data.
            </p>
          </div>
          {currentUser && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 dark:bg-cyan-950/60 border border-cyan-400/30 text-cyan-700 dark:text-cyan-300 text-xs font-semibold self-start sm:self-auto">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Current Level: {currentUser.level || 1} ({currentUser.xp || 0} XP)</span>
            </div>
          )}
        </div>

        {/* Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. Clear Day Routine */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Clear Day-Wise Routine (0 Plans)
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Clears scheduled time blocks leaving exactly 0 plans for any day or all days, without affecting habits or XP.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setConfirmClearTodayModal(true)}
                className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-700/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Trash2 className="w-3.5 h-3.5 text-amber-500" />
                Clear Today
              </button>
              <button
                onClick={() => setConfirmClearAllRoutinesModal(true)}
                className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/60 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                Clear All (0 Plans)
              </button>
            </div>
          </div>

          {/* 2. Clear Month Habit Checks */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Clear Month Habit Checks
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Unchecks all habit checkmarks for {appState.selectedMonth}, keeping your habit definitions and progress safe.
              </p>
            </div>
            <button
              onClick={() => setConfirmClearHabitsModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-700/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors flex items-center justify-center gap-1.5 shadow-xs w-full"
            >
              <RotateCcw className="w-3.5 h-3.5 text-sky-500" />
              Clear Habit Checks ({appState.selectedMonth})
            </button>
          </div>

          {/* 3. Restore Default Discipline Template */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Restore Sample Discipline Routine
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Loads curated Deep Work, DSA, and workout blocks alongside standard habits.
              </p>
            </div>
            <button
              onClick={() => setConfirmDefaultsModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-700/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors flex items-center justify-center gap-1.5 shadow-xs w-full"
            >
              <RotateCcw className="w-3.5 h-3.5 text-indigo-500" />
              Restore Sample Template
            </button>
          </div>

          {/* 4. Clear 365-Day Annual Heatmap */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/60 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-500" />
                Clear 365-Day Annual Heatmap
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Clears all annual habit logs, deep work history, and daily ratings across the year for a completely blank 365-day consistency grid.
              </p>
            </div>
            <button
              onClick={() => setConfirmClearHeatmapModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-700/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 transition-colors flex items-center justify-center gap-1.5 shadow-xs w-full"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Annual Heatmap
            </button>
          </div>

          {/* 5. Reset Level & Progress to Level 1 */}
          <div className="p-4 rounded-xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-amber-900 dark:text-amber-300">
                Reset Progress to Level 1 (Fresh Start)
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Resets your account rank to Novice (Level 1, 0 XP, 0 streak), allowing you to experience the gamification progression from the beginning.
              </p>
            </div>
            <button
              onClick={() => setConfirmResetLevelModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors flex items-center justify-center gap-1.5 shadow-xs w-full"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Level to Level 1 (0 XP)
            </button>
          </div>

          {/* 6. Reset to Blank Slate */}
          <div className="p-4 rounded-xl bg-red-50/30 dark:bg-red-950/20 border border-red-200/80 dark:border-red-900/40 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-red-900 dark:text-red-300">
                Reset All to Blank Slate
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Clears all tasks, habit records, and annual heatmaps to start completely fresh.
              </p>
            </div>
            <button
              onClick={() => {
                setAlsoResetLevelInBlank(false);
                setConfirmBlankModal(true);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-red-600/20 w-full"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Tasks & Habits
            </button>
          </div>

          {/* 7. Delete User Account */}
          <div className="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-900/50 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-rose-900 dark:text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                Delete My Account
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Permanently delete your account profile and erase all isolated workspace records from this system.
              </p>
            </div>
            <button
              onClick={() => {
                setDeleteAccountInput('');
                setConfirmDeleteAccountModal(true);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-700 hover:bg-rose-800 text-white transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-rose-700/20 w-full"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Account Permanently
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Clear Today Routine Modal */}
      {confirmClearTodayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-amber-500" />
              Clear Today's Routine?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This will remove all scheduled time blocks for today ({appState.currentDate}), setting it to 0 plans. Your habits and level progress will NOT be affected.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmClearTodayModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onClearTodayTasks) onClearTodayTasks();
                  setConfirmClearTodayModal(false);
                  setExportNotice("Today's routine cleared (0 plans scheduled).");
                  setTimeout(() => setExportNotice(null), 3500);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 shadow-sm"
              >
                Clear Routine
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear All Day-Wise Routines Modal */}
      {confirmClearAllRoutinesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-500" />
              Clear All Days' Routines (0 Plans)?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This will clear scheduled time blocks across all dates, resetting every day to 0 plans. Your habits, heatmap consistency records, and XP progress will NOT be affected.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmClearAllRoutinesModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onClearAllRoutines) {
                    onClearAllRoutines();
                  } else if (onClearTodayTasks) {
                    onClearTodayTasks();
                  }
                  setConfirmClearAllRoutinesModal(false);
                  setExportNotice('All day-wise routines cleared to 0 plans.');
                  setTimeout(() => setExportNotice(null), 3500);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 shadow-sm"
              >
                Clear All Days
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear Month Habit Checks Modal */}
      {confirmClearHabitsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              Clear Month Habit Checks?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This will uncheck all habit checkboxes for {appState.selectedMonth}. Your habit definitions and level progress will remain intact.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmClearHabitsModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onClearMonthHabits) onClearMonthHabits();
                  setConfirmClearHabitsModal(false);
                  setExportNotice(`Habit checks for ${appState.selectedMonth} cleared.`);
                  setTimeout(() => setExportNotice(null), 3500);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 shadow-sm"
              >
                Clear Habit Checks
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear Heatmap History Modal */}
      {confirmClearHeatmapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-500" />
              Clear Annual Heatmap?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This will clear all 365-day habit check history, logged deep work sessions, and daily ratings across the year for a completely blank fresh start.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmClearHeatmapModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onClearHeatmap) onClearHeatmap();
                  setConfirmClearHeatmapModal(false);
                  setExportNotice('365-Day Annual Heatmap history cleared.');
                  setTimeout(() => setExportNotice(null), 3500);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 shadow-sm"
              >
                Clear Heatmap
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Progress to Level 1 Modal */}
      {confirmResetLevelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-amber-500" />
              Reset to Level 1 (0 XP)?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This will reset your warrior rank to <strong className="text-amber-500 font-semibold">Level 1 (Novice, 0 XP, 0 streak)</strong> so you can progress from the start like a new user. Your daily tasks and habits will NOT be deleted.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmResetLevelModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (onResetProfileToLevel1) onResetProfileToLevel1();
                  setConfirmResetLevelModal(false);
                  setExportNotice('Account reset to Level 1 (0 XP, Novice rank) successfully.');
                  setTimeout(() => setExportNotice(null), 4000);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 shadow-sm"
              >
                Reset to Level 1
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Blank Modal */}
      {confirmBlankModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-500" />
              Confirm Reset to Blank Slate?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This will clear all daily task schedules, habit records, and ratings so you can start clean.
            </p>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={alsoResetLevelInBlank}
                onChange={(e) => setAlsoResetLevelInBlank(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-red-600 focus:ring-red-500"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300">
                <strong className="block font-semibold">Also reset account rank to Level 1 (0 XP, Novice)</strong>
                Uncheck to keep your current XP and level.
              </span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmBlankModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onResetToBlank(alsoResetLevelInBlank);
                  setConfirmBlankModal(false);
                  setExportNotice(
                    alsoResetLevelInBlank
                      ? 'Reset to blank slate completed with Level 1 (0 XP) fresh start.'
                      : 'Reset to blank slate completed.'
                  );
                  setTimeout(() => setExportNotice(null), 4000);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 shadow-sm"
              >
                Yes, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Account Modal */}
      {confirmDeleteAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0b1329] border border-rose-300 dark:border-rose-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Permanently Delete Account?
                </h4>
                <p className="text-xs text-slate-500">
                  Irreversible account & workspace erasure
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This action will permanently delete your user profile <strong>({currentUser?.name})</strong> and wipe all stored habits, daily schedules, and XP logs from this browser.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Type <span className="font-mono text-rose-500 font-bold">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteAccountInput}
                onChange={(e) => setDeleteAccountInput(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setConfirmDeleteAccountModal(false);
                  setDeleteAccountInput('');
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                disabled={deleteAccountInput !== 'DELETE'}
                onClick={() => {
                  setConfirmDeleteAccountModal(false);
                  if (onDeleteAccount) {
                    onDeleteAccount();
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:pointer-events-none text-white shadow-md shadow-rose-600/20"
              >
                Permanently Delete Account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Restore Defaults Modal */}
      {confirmDefaultsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              Restore Sample Discipline Template?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              This will load the curated Deep Work, DSA Practice, Workout, and Reading habits alongside structured daily time blocks.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDefaultsModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onResetToDefaults();
                  setConfirmDefaultsModal(false);
                  setExportNotice('Sample routine template restored.');
                  setTimeout(() => setExportNotice(null), 3500);
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-cyan-500 to-indigo-600 text-white hover:opacity-90 shadow-sm"
              >
                Restore Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
