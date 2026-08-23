import { RoutineTask, HabitItem } from '../types';
import { playCompletionChime, playHapticClick } from './soundService';

export interface NotificationSettings {
  enabled: boolean;
  preBlockReminder: boolean;
  preBlockMinutes: number; // e.g. 5
  eveningReminder?: boolean;
  eveningStreakGuard?: boolean;
  eveningReminderTime: string; // e.g. "21:00"
  soundAlerts?: boolean;
  soundEnabled?: boolean;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  enabled: true,
  preBlockReminder: true,
  preBlockMinutes: 5,
  eveningReminder: true,
  eveningStreakGuard: true,
  eveningReminderTime: '21:00',
  soundAlerts: true,
  soundEnabled: true,
};

const STORAGE_KEY = 'zenith_notification_settings';
const FIRED_REMINDERS_KEY = 'zenith_fired_reminders';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch (error) {
    console.warn('Failed to request notification permission:', error);
    return 'denied';
  }
}

export function getNotificationSettings(): NotificationSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {}
  return DEFAULT_SETTINGS;
}

export function saveNotificationSettings(settings: NotificationSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

export function showDesktopNotification(title: string, options?: NotificationOptions): boolean {
  if (!isNotificationSupported()) return false;

  if (Notification.permission === 'granted') {
    try {
      const n = new Notification(title, {
        icon: '/vite.svg',
        badge: '/vite.svg',
        silent: false,
        ...options,
      });

      n.onclick = () => {
        window.focus();
        n.close();
      };
      return true;
    } catch (e) {
      console.warn('Error showing notification:', e);
    }
  }
  return false;
}

// In-memory set of already triggered notification keys for today to prevent duplicates
const triggeredToday = new Set<string>();

/**
 * Check routine tasks and notify 5 minutes before scheduled start
 */
export function checkAndTriggerPreBlockReminders(
  tasks: RoutineTask[],
  settings: NotificationSettings = getNotificationSettings()
): void {
  if (!settings.enabled || !settings.preBlockReminder) return;

  const now = new Date();
  const currentMinutesSinceMidnight = now.getHours() * 60 + now.getMinutes();
  const currentSeconds = now.getSeconds();
  const todayDateStr = now.toISOString().slice(0, 10);

  tasks.forEach((task) => {
    if (!task.startTime || task.status === 'completed') return;

    const [startH, startM] = task.startTime.split(':').map(Number);
    if (isNaN(startH) || isNaN(startM)) return;

    const taskMinutesSinceMidnight = startH * 60 + startM;
    const diffMinutes = taskMinutesSinceMidnight - currentMinutesSinceMidnight;

    // Trigger when within preBlockMinutes (e.g. 5 mins before) and within 45s of the mark
    if (diffMinutes === settings.preBlockMinutes && currentSeconds <= 45) {
      const reminderKey = `pre_${todayDateStr}_${task.id}_${task.startTime}`;
      if (!triggeredToday.has(reminderKey)) {
        triggeredToday.add(reminderKey);

        const title = `⏰ Upcoming Focus Block: ${task.title}`;
        const body = `Scheduled to start at ${task.startTime} (in ${settings.preBlockMinutes} minutes). Prepare your focus environment.`;

        const shown = showDesktopNotification(title, {
          body,
          tag: reminderKey,
        });

        if (settings.soundAlerts) {
          playCompletionChime();
        }
      }
    }
  });
}

/**
 * Evening Habit Reminder: check at scheduled time if any habits remain uncompleted
 */
export function checkAndTriggerEveningHabitReminder(
  habits: HabitItem[],
  todayHabitState: { [habitId: string]: boolean } = {},
  settings: NotificationSettings = getNotificationSettings()
): void {
  const isEveningEnabled = settings.eveningReminder !== false && settings.eveningStreakGuard !== false;
  if (!settings.enabled || !isEveningEnabled || !habits.length) return;

  const now = new Date();
  const currentHH = String(now.getHours()).padStart(2, '0');
  const currentMM = String(now.getMinutes()).padStart(2, '0');
  const currentHHMM = `${currentHH}:${currentMM}`;
  const todayDateStr = now.toISOString().slice(0, 10);

  if (currentHHMM === settings.eveningReminderTime && now.getSeconds() <= 45) {
    const reminderKey = `evening_${todayDateStr}_streak_guard`;
    if (!triggeredToday.has(reminderKey)) {
      triggeredToday.add(reminderKey);

      const totalHabits = habits.length;
      const completedCount = habits.filter((h) => todayHabitState[h.id]).length;
      const incompleteCount = totalHabits - completedCount;

      if (incompleteCount > 0) {
        const title = `🔥 Evening Streak Guard: ${incompleteCount} habits remaining!`;
        const body = `You have completed ${completedCount}/${totalHabits} habits today. Complete your evening anchors to keep your active streak alive!`;

        showDesktopNotification(title, {
          body,
          tag: reminderKey,
        });

        if (settings.soundAlerts) {
          playCompletionChime();
        }
      }
    }
  }
}

/**
 * Test notification helper
 */
export async function sendTestNotification(): Promise<boolean> {
  playHapticClick('crisp');
  if (getNotificationPermission() !== 'granted') {
    const perm = await requestNotificationPermission();
    if (perm !== 'granted') return false;
  }

  const success = showDesktopNotification('🛡️ Zenith Tracker Notifications Active', {
    body: 'Pre-block alerts (5m prior) and Evening Streak Guard (21:00) are fully operational.',
  });

  playCompletionChime();
  return success;
}
