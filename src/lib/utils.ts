import { ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime12h(time24: string): string {
  if (!time24) return '';
  const [hoursStr, mins] = time24.split(':');
  let hours = parseInt(hoursStr, 10);
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${mins.padStart(2, '0')} ${ampm}`;
}

export function calculateDurationHours(startTime: string, endTime: string): number {
  if (!startTime || !endTime) return 0;
  const [sH, sM] = startTime.split(':').map(Number);
  const [eH, eM] = endTime.split(':').map(Number);
  const startMin = sH * 60 + sM;
  const endMin = eH * 60 + eM;
  const diff = endMin >= startMin ? endMin - startMin : 24 * 60 - startMin + endMin;
  return Math.round((diff / 60) * 10) / 10;
}

export function getMinutesFromTimeString(time: string): number {
  if (!time) return 0;
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function isTimeInBlock(currentHHMM: string, startTime: string, endTime: string): boolean {
  if (!currentHHMM || !startTime || !endTime) return false;
  const current = getMinutesFromTimeString(currentHHMM);
  const start = getMinutesFromTimeString(startTime);
  const end = getMinutesFromTimeString(endTime);
  if (end >= start) {
    return current >= start && current < end;
  }
  // Crosses midnight
  return current >= start || current < end;
}

export function getTimeProgressPercent(currentHHMM: string, startTime: string, endTime: string): number {
  if (!startTime || !endTime || !currentHHMM) return 0;
  const current = getMinutesFromTimeString(currentHHMM);
  const start = getMinutesFromTimeString(startTime);
  const end = getMinutesFromTimeString(endTime);
  const total = end >= start ? end - start : 24 * 60 - start + end;
  if (total <= 0) return 0;
  const elapsed = end >= start ? current - start : (current >= start ? current - start : 24 * 60 - start + current);
  if (elapsed < 0) return 0;
  if (elapsed > total) return 100;
  return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
}

export function getMinutesUntil(currentHHMM: string, targetHHMM: string): number {
  const current = getMinutesFromTimeString(currentHHMM);
  const target = getMinutesFromTimeString(targetHHMM);
  if (target >= current) {
    return target - current;
  }
  return 24 * 60 - current + target;
}

export function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(Math.max(0, totalSeconds) / 60);
  const secs = Math.floor(Math.max(0, totalSeconds) % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  // monthIndex is 0-based
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getDayOfWeekName(yearOrDate: number | Date, monthIndex?: number, day?: number): string {
  if (yearOrDate instanceof Date) {
    return yearOrDate.toLocaleDateString('en-US', { weekday: 'short' });
  }
  const date = new Date(yearOrDate, monthIndex ?? 0, day ?? 1, 12, 0, 0);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

/**
 * Formats a Date object into "YYYY-MM-DD" strictly in local time (never shifts due to UTC).
 */
export function formatLocalDateToYMD(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Formats a Date object into "YYYY-MM" strictly in local time.
 */
export function formatLocalDateToYM(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Parses "YYYY-MM-DD" string strictly into a local Date at 12:00:00 noon (avoids DST midnight shifts).
 */
export function parseYMDToLocalDate(dateStr: string): Date {
  if (!dateStr || typeof dateStr !== 'string') return new Date();
  const parts = dateStr.split('-').map(Number);
  if (parts.length < 3 || isNaN(parts[0]) || isNaN(parts[1]) || isNaN(parts[2])) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
}

/**
 * Gets today's date formatted as "YYYY-MM-DD" in local time.
 */
export function getTodayYMD(): string {
  return formatLocalDateToYMD(new Date());
}

/**
 * Gets current month formatted as "YYYY-MM" in local time.
 */
export function getCurrentMonthYM(): string {
  return formatLocalDateToYM(new Date());
}

/**
 * Adds or subtracts days to a "YYYY-MM-DD" string, returning a new "YYYY-MM-DD" string in local time.
 */
export function addDaysToYMD(dateStr: string, days: number): string {
  const d = parseYMDToLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDateToYMD(d);
}

/**
 * Formats a "YYYY-MM-DD" string into a display date string (e.g., "Sunday, Jan 4, 2026").
 */
export function formatYMDToDisplay(
  dateStr: string,
  options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }
): string {
  const d = parseYMDToLocalDate(dateStr);
  return d.toLocaleDateString('en-US', options);
}
