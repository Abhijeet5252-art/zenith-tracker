import React, { useState } from 'react';
import { AppState, UserProfile, CategoryDefinition } from '../types';
import { 
  Download, 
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
  BarChart3,
  Flame,
  Copy,
  Smartphone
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
  onResetToBlank: () => void;
  onToggleTheme: () => void;
  onToggleContrast: () => void;
  onTriggerGCalConnect: () => void;
  onDisconnectGCal: () => void;
  onOpenAuthModal?: () => void;
  onLogout?: () => void;
  onDeleteAccount?: () => void;
  onUpdateCategories?: (categories: CategoryDefinition[]) => void;
  onUpdateRestDays?: (restDays: number[]) => void;
  onOpenWeeklyReportModal?: () => void;
  onOpenPublicProfile?: () => void;
  onOpenAndroidInstallModal?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  appState,
  currentUser,
  onResetToBlank,
  onToggleTheme,
  onToggleContrast,
  onTriggerGCalConnect,
  onDisconnectGCal,
  onOpenAuthModal,
  onLogout,
  onDeleteAccount,
  onUpdateCategories,
  onUpdateRestDays,
  onOpenWeeklyReportModal,
  onOpenPublicProfile,
  onOpenAndroidInstallModal,
}) => {
  const [confirmBlankModal, setConfirmBlankModal] = useState(false);
  const [confirmDeleteAccountModal, setConfirmDeleteAccountModal] = useState(false);
  const [deleteAccountInput, setDeleteAccountInput] = useState('');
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
  const [newCatColor, setNewCatColor] = useState('#2f6f52');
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

  const cardClass = `p-6 rounded-3xl bg-[var(--bg-surface)] border transition-colors ${
    appState.highContrast ? 'border-[var(--border-strong)]' : 'border-[var(--border-hairline)]'
  }`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className={cardClass}>
        <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)] tracking-tight">
          Settings & Data Management
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Control your appearance themes, export full productivity records, or sync with external calendars.
        </p>

        {exportNotice && (
          <div className="mt-4 p-3 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-2">
            <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            {exportNotice}
          </div>
        )}
      </div>

      {/* User Account & Isolated Workspace Identity */}
      {currentUser && (
        <div className={`${cardClass} space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-[var(--accent-primary)]/40"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] font-display font-semibold text-lg flex items-center justify-center">
                  {currentUser.name[0]}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    {currentUser.name}
                  </h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20 uppercase tracking-wider">
                    {currentUser.accountType || currentUser.tier}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
                  ID: <span className="text-[var(--accent-primary)]">{currentUser.id}</span> • {currentUser.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onOpenAuthModal && (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-inset)] text-[var(--text-primary)] hover:border-[var(--border-strong)] border border-[var(--border-hairline)] transition-colors"
                >
                  Switch Profile
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/25 transition-colors"
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-[var(--border-hairline)] text-xs">
            <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
              <span className="text-[10px] text-[var(--text-muted)] block uppercase tracking-wider font-semibold">Active Streak</span>
              <span className="font-bold text-[var(--accent-amber)] font-mono tabular-nums text-sm">{currentUser.currentStreak} Days</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
              <span className="text-[10px] text-[var(--text-muted)] block uppercase tracking-wider font-semibold">Deep Work</span>
              <span className="font-bold text-[var(--accent-primary)] font-mono tabular-nums text-sm">{((currentUser.totalFocusMinutes || 0) / 60).toFixed(1)} hrs</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] col-span-2 sm:col-span-1">
              <span className="text-[10px] text-[var(--text-muted)] block uppercase tracking-wider font-semibold">Data Isolation</span>
              <span className="font-semibold text-[var(--text-primary)] text-sm">Protected Sandbox</span>
            </div>
          </div>
        </div>
      )}

      {/* Security & Password Management */}
      {currentUser && (
        <div className={`${cardClass} space-y-4`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/25">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Security & Password
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Update your workspace password at any time. (Default initial password: <code className="font-mono text-[var(--accent-primary)]">password123</code>)
                </p>
              </div>
            </div>
          </div>

          {passwordNotice && (
            <div className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 ${
              passwordNotice.type === 'success'
                ? 'bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 text-[var(--accent-primary)]'
                : 'bg-rose-500/10 border border-rose-500/25 text-rose-500'
            }`}>
              {passwordNotice.type === 'success' ? (
                <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
              )}
              <span>{passwordNotice.text}</span>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" />
                  <input
                    type={showPassToggle ? 'text' : 'password'}
                    placeholder="Current password..."
                    value={currentPasswordInput}
                    onChange={(e) => setCurrentPasswordInput(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-amber)] font-mono transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassToggle(!showPassToggle)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassToggle ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  New Password (min 4 chars)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" />
                  <input
                    type={showPassToggle ? 'text' : 'password'}
                    placeholder="New password..."
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-amber)] font-mono transition-colors"
                    required
                    minLength={4}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" />
                  <input
                    type={showPassToggle ? 'text' : 'password'}
                    placeholder="Re-type new password..."
                    value={confirmNewPasswordInput}
                    onChange={(e) => setConfirmNewPasswordInput(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-[var(--bg-inset)] border border-[var(--border-hairline)] rounded-xl text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-hidden focus:border-[var(--accent-amber)] font-mono transition-colors"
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
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-amber)] hover:opacity-90 text-[var(--accent-primary-fg)] transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isChangingPassword ? (
                  <div className="w-3.5 h-3.5 border-2 border-[var(--accent-primary-fg)]/30 border-t-[var(--accent-primary-fg)] rounded-full animate-spin" />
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
      <div className={`${cardClass} space-y-4`}>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
          Theme & Display
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
                {appState.theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Appearance</p>
                <p className="text-xs text-[var(--text-secondary)] capitalize">
                  {appState.theme} Mode ({appState.theme === 'dark' ? 'Warm Obsidian & Sage' : 'Editorial Stone & Sage'})
                </p>
              </div>
            </div>
            <button
              onClick={onToggleTheme}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors shrink-0"
            >
              Switch to {appState.theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/20">
                <Contrast className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">High Contrast</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {appState.highContrast ? 'Enabled for maximal legibility' : 'Standard editorial hairline contrast'}
                </p>
              </div>
            </div>
            <button
              onClick={onToggleContrast}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 ${
                appState.highContrast 
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] border-[var(--accent-primary)]' 
                  : 'bg-[var(--bg-surface)] border-[var(--border-strong)] text-[var(--text-primary)]'
              }`}
            >
              {appState.highContrast ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>

      {/* Android & PWA App Installation Card */}
      <div className={`${cardClass} space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Android App & PWA Installation
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
                  Android Ready
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Download Zenith to your Android phone with offline storage, full-screen canvas, and zero battery drain.
              </p>
            </div>
          </div>

          {onOpenAndroidInstallModal && (
            <button
              onClick={() => {
                playHapticClick('thock');
                onOpenAndroidInstallModal();
              }}
              className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shrink-0"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Download & Setup</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
            <p className="text-xs font-semibold text-[var(--text-primary)]">Chrome on Android</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Tap Chrome menu ⋮ → "Install app" to add to launcher
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
            <p className="text-xs font-semibold text-[var(--text-primary)]">Full Offline Cache</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              SW Cache v2 enabled for complete offline continuity
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
            <p className="text-xs font-semibold text-[var(--text-primary)]">APK Packaging</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Build signed APK / AAB via PWABuilder or Bubblewrap
            </p>
          </div>
        </div>
      </div>

      {/* Google Calendar Integration */}
      <div className={`${cardClass} space-y-4`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Google Calendar Synchronization
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Automatically push time-blocked deep work and study sessions directly to your primary calendar.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {appState.gcalConnected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 text-[var(--accent-primary)] text-xs font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> Connected
              </span>
            ) : (
              <span className="text-xs text-[var(--text-muted)]">Not Connected</span>
            )}
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)]">
          <div className="text-xs text-[var(--text-secondary)] space-y-1">
            <p className="font-medium text-[var(--text-primary)]">
              {appState.gcalConnected 
                ? `Active Account: ${appState.gcalEmail || 'Google User'}`
                : 'Connect your Google account to enable 1-click schedule sync.'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Creates events with color-coded categories matching Deep Work, Study, Health, and Admin.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {appState.gcalConnected ? (
              <button
                onClick={onDisconnectGCal}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/25 transition-colors"
              >
                Disconnect
              </button>
            ) : (
              <button
                onClick={onTriggerGCalConnect}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] transition-all flex items-center gap-2"
              >
                <Calendar className="w-3.5 h-3.5" />
                Connect Calendar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Web Push Notifications & Evening Streak Guard */}
      <div className={`${cardClass} space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/25">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  Web Push Notifications & Streak Guard
                </h3>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  notifPermission === 'granted'
                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/25'
                    : notifPermission === 'denied'
                    ? 'bg-rose-500/10 text-rose-500 border-rose-500/25'
                    : 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border-[var(--accent-amber)]/25'
                }`}>
                  {notifPermission === 'granted' ? 'Active / Granted' : notifPermission === 'denied' ? 'Permission Blocked' : 'Permission Required'}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Receive browser alerts 5 minutes before scheduled routine blocks and get evening streak defense warnings.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {notifPermission !== 'granted' ? (
              <button
                type="button"
                onClick={handleRequestPermission}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-amber)] hover:opacity-90 text-[var(--accent-primary-fg)] transition-all flex items-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Enable Push Alerts</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSendTestNotif}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-inset)] hover:border-[var(--border-strong)] text-[var(--text-primary)] border border-[var(--border-hairline)] transition-all flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                <span>Send Test Alert</span>
              </button>
            )}
          </div>
        </div>

        {testNotifNotice && (
          <div className="p-3 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/25 text-[var(--accent-amber)] text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{testNotifNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {/* Pre-block reminder toggle */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">5-Min Pre-Block Alert</p>
              <p className="text-[11px] text-[var(--text-muted)]">Alert before task starts</p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifSetting('preBlockReminder')}
              className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${
                notifSettings.preBlockReminder ? 'bg-[var(--accent-amber)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span className={`block w-4 h-4 rounded-full bg-[var(--bg-surface)] transition-transform ${
                notifSettings.preBlockReminder ? 'translate-x-5' : 'translate-x-1'
              }`} />
            </button>
          </div>

          {/* Evening Streak Guard Toggle */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">Evening Streak Guard</p>
              <div className="flex items-center gap-1 mt-0.5">
                <input
                  type="time"
                  value={notifSettings.eveningReminderTime || '21:00'}
                  onChange={(e) => handleUpdateEveningTime(e.target.value)}
                  className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[10px] font-mono tabular-nums text-[var(--text-primary)]"
                />
                <span className="text-[10px] text-[var(--text-muted)]">warns missed</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifSetting('eveningStreakGuard')}
              className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${
                notifSettings.eveningStreakGuard ? 'bg-[var(--accent-amber)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span className={`block w-4 h-4 rounded-full bg-[var(--bg-surface)] transition-transform ${
                notifSettings.eveningStreakGuard ? 'translate-x-5' : 'translate-x-1'
              }`} />
            </button>
          </div>

          {/* Audio Chimes */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)]">Audio Chimes</p>
              <p className="text-[11px] text-[var(--text-muted)]">Procedural bell on trigger</p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifSetting('soundEnabled')}
              className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${
                notifSettings.soundEnabled ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span className={`block w-4 h-4 rounded-full bg-[var(--bg-surface)] transition-transform ${
                notifSettings.soundEnabled ? 'translate-x-5' : 'translate-x-1'
              }`} />
            </button>
          </div>
        </div>
      </div>

      {/* Public Accountability Profile */}
      <div className={`${cardClass} space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Public Accountability Ledger
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Share a privacy-anonymized accountability ledger with friends.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onOpenPublicProfile && (
              <button
                type="button"
                onClick={onOpenPublicProfile}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] flex items-center gap-1.5 transition-all"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>View Public Profile</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--text-primary)]">Your Public Profile URL:</p>
            <p className="text-xs font-mono text-[var(--accent-primary)] break-all select-all">
              {publicProfileUrl}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Privacy-first: Specific task notes and confidential habit titles are shielded automatically.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyProfileUrl}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-all flex items-center gap-1.5 shrink-0"
          >
            {copiedProfileUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span className="text-[var(--accent-primary)]">Copied URL!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span>Copy URL</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Weekly Retrospective & Notion / Obsidian Markdown Exporter */}
      <div className={`${cardClass} space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Weekly Retrospective & Notion / PDF Exporter
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Generate clean, structured weekly retrospectives formatted for direct paste into Notion, Obsidian, or Print-to-PDF.
              </p>
            </div>
          </div>

          {onOpenWeeklyReportModal && (
            <button
              type="button"
              onClick={onOpenWeeklyReportModal}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] flex items-center gap-1.5 transition-all shrink-0"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Launch Weekly Retrospective</span>
            </button>
          )}
        </div>
      </div>

      {/* Configurable Rest / Grace Days */}
      <div className={`${cardClass} space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Scheduled Rest & Streak Grace Days
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Designate planned rest days. Missed habit check-offs on scheduled grace days will not break your consecutive streak.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums font-semibold px-2.5 py-1 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20 self-start sm:self-auto">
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
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="block text-xs font-semibold">{day.name}</span>
                  <span className={`text-[10px] mt-0.5 block ${isSelected ? 'opacity-90 font-semibold' : 'text-[var(--text-muted)]'}`}>
                    {isSelected ? 'Grace' : 'Active'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Custom Category & Tag Engine */}
      <div className={`${cardClass} space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Custom Category & Tag Engine
              </h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Customize tags and color coding across routine blocks, habits, and focus analytics.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAddingCategory(!isAddingCategory)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] transition-all flex items-center justify-center gap-1.5 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Category</span>
          </button>
        </div>

        {isAddingCategory && (
          <form onSubmit={handleAddCategory} className="p-4 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  placeholder="e.g., Coding, Mindfulness, Reading"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-xl text-xs text-[var(--text-primary)] focus:outline-hidden focus:border-[var(--accent-primary)]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Color Palette
                </label>
                <div className="flex items-center gap-2 flex-wrap pt-0.5">
                  {[
                    '#78b896', '#2f6f52', '#e0a958', '#b87924',
                    '#64748b', '#10b981', '#d97706', '#0d9488', '#84cc16', '#e11d48'
                  ].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewCatColor(hex)}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        newCatColor === hex ? 'scale-125 border-[var(--text-primary)]' : 'border-transparent hover:scale-110'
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
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)]"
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
              className="p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 truncate">
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {cat.name}
                </span>
              </div>
              {!cat.isDefault && (
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="p-1 text-[var(--text-muted)] hover:text-rose-500 transition-colors"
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
      <div className={`${cardClass} space-y-4`}>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)]">
          Data Export & Portability
        </h3>
        <p className="text-xs text-[var(--text-secondary)]">
          All data is automatically preserved in your browser's local storage. You can download complete backups at any time.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <button
            onClick={handleExportJSON}
            className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-inset)] hover:border-[var(--border-strong)] border border-[var(--border-hairline)] transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
                <FileJson className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                  Export Full Data (JSON)
                </p>
                <p className="text-xs text-[var(--text-muted)]">Tasks, habit logs, focus ratings</p>
              </div>
            </div>
            <Download className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors" />
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-inset)] hover:border-[var(--border-strong)] border border-[var(--border-hairline)] transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/20">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-amber)] transition-colors">
                  Export Monthly Matrix (CSV)
                </p>
                <p className="text-xs text-[var(--text-muted)]">Spreadsheet-ready 31-day table</p>
              </div>
            </div>
            <Download className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-amber)] transition-colors" />
          </button>
        </div>
      </div>

      {/* Data Management & Reset Controls (Only 2 Cards Kept) */}
      <div className={`${cardClass} space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--accent-amber)]" /> Reset & Clear Controls
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Reset your workspace data or permanently delete your account.
            </p>
          </div>
        </div>

        {/* Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          {/* 1. Reset to Blank Slate */}
          <div className="p-4 rounded-2xl bg-rose-500/[0.06] border border-rose-500/25 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-rose-500">
                Reset All to Blank Slate
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Clears all tasks, habit records, and annual heatmaps to start completely fresh.
              </p>
            </div>
            <button
              onClick={() => {
                setConfirmBlankModal(true);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors flex items-center justify-center gap-1.5 w-full"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Tasks & Habits
            </button>
          </div>

          {/* 2. Delete User Account */}
          <div className="p-4 rounded-2xl bg-rose-500/[0.08] border border-rose-500/35 flex flex-col justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-rose-500 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Delete My Account
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Permanently delete your account profile and erase all isolated workspace records from this system.
              </p>
            </div>
            <button
              onClick={() => {
                setDeleteAccountInput('');
                setConfirmDeleteAccountModal(true);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-700 hover:bg-rose-800 text-white transition-colors flex items-center justify-center gap-1.5 w-full"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Account Permanently
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Blank Modal */}
      {confirmBlankModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h4 className="font-display text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-500" />
              Confirm Reset to Blank Slate?
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              This will clear all daily task schedules, habit records, and ratings so you can start clean.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmBlankModal(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-inset)]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onResetToBlank();
                  setConfirmBlankModal(false);
                  setExportNotice('Reset to blank slate completed.');
                  setTimeout(() => setExportNotice(null), 4000);
                }}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
              >
                Yes, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Account Modal */}
      {confirmDeleteAccountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
          <div className="bg-[var(--bg-surface)] border border-rose-500/40 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-500">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Permanently Delete Account?
                </h4>
                <p className="text-xs text-[var(--text-muted)]">
                  Irreversible account & workspace erasure
                </p>
              </div>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              This action will permanently delete your user profile <strong>({currentUser?.name})</strong> and wipe all stored habits and daily schedules from this browser.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                Type <span className="font-mono text-rose-500 font-bold">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteAccountInput}
                onChange={(e) => setDeleteAccountInput(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] focus:outline-hidden focus:border-rose-500 text-[var(--text-primary)] font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setConfirmDeleteAccountModal(false);
                  setDeleteAccountInput('');
                }}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-inset)]"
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
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:pointer-events-none text-white"
              >
                Permanently Delete Account
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
