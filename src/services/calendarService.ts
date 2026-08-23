import { RoutineTask } from '../types';

// Google Calendar API & .ICS Calendar Integration Engine

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
            error_callback?: (err: unknown) => void;
          }) => {
            requestAccessToken: () => void;
          };
        };
      };
    };
  }
}

// 1. Export Standard RFC 5545 .ICS File for 1-Click Import into Apple Calendar, Google Calendar, Outlook
export function exportTasksToICS(dateStr: string, tasks: RoutineTask[]): void {
  if (!tasks || tasks.length === 0) return;

  const formatDateForICS = (dateOnly: string, timeOnly: string): string => {
    // format YYYYMMDDTHHMMSS
    const cleanDate = dateOnly.replace(/-/g, '');
    const cleanTime = timeOnly.replace(/:/g, '') + '00';
    return `${cleanDate}T${cleanTime}`;
  };

  const nowUTC = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  let icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Zenith Tracker//Discipline Routine//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Zenith Daily Schedule',
    'X-WR-TIMEZONE:' + (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'),
  ];

  tasks.forEach((task) => {
    const dtStart = formatDateForICS(dateStr, task.startTime);
    const dtEnd = formatDateForICS(dateStr, task.endTime);
    const uid = `zenith-${task.id}-${dateStr}@zenithtracker.app`;

    icsContent.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${nowUTC}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:[Zenith] ${task.title.replace(/[,;]/g, ' ')}`,
      `DESCRIPTION:Category: ${task.category.toUpperCase()}\\nStatus: ${task.status}\\n${task.notes ? task.notes.replace(/[\n\r]/g, ' ') : ''}\\nSynced from Zenith Tracker Dashboard.`,
      `STATUS:CONFIRMED`,
      `CATEGORIES:${task.category.toUpperCase()}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT10M',
      'ACTION:DISPLAY',
      `DESCRIPTION:Reminder: ${task.title} starting in 10 minutes`,
      'END:VALARM',
      'END:VEVENT'
    );
  });

  icsContent.push('END:VCALENDAR');

  const blob = new Blob([icsContent.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `zenith-schedule-${dateStr}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// 2. Generate 1-Click Google Calendar Web URL
export function getGoogleCalendarWebUrl(dateStr: string, task: RoutineTask): string {
  const cleanDate = dateStr.replace(/-/g, '');
  const cleanStart = task.startTime.replace(/:/g, '') + '00';
  const cleanEnd = task.endTime.replace(/:/g, '') + '00';

  const datesParam = `${cleanDate}T${cleanStart}/${cleanDate}T${cleanEnd}`;
  const titleParam = encodeURIComponent(`[Zenith] ${task.title}`);
  const detailsParam = encodeURIComponent(
    `Category: ${task.category.toUpperCase()}\nStatus: ${task.status}\n${task.notes || ''}\nCreated via Zenith Tracker.`
  );

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${titleParam}&dates=${datesParam}&details=${detailsParam}`;
}

// 3. Direct Google Calendar API Event Creation
export async function createGoogleCalendarEvent(
  accessToken: string,
  task: RoutineTask,
  dateStr: string
): Promise<{ success: boolean; eventId?: string; error?: string }> {
  try {
    const startDateTime = `${dateStr}T${task.startTime}:00`;
    const endDateTime = `${dateStr}T${task.endTime}:00`;

    const eventPayload = {
      summary: `[Zenith] ${task.title}`,
      description: `${task.notes ? task.notes + '\n\n' : ''}Category: ${task.category.toUpperCase()}\nStatus: ${task.status}\nSynced from Zenith Tracker Dashboard.`,
      start: {
        dateTime: new Date(startDateTime).toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      end: {
        dateTime: new Date(endDateTime).toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      colorId: getGCalColorId(task.category),
    };

    const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventPayload),
    });

    if (!response.ok) {
      const errJson = await response.json();
      return { success: false, error: errJson.error?.message || 'Failed to create calendar event' };
    }

    const data = await response.json();
    return { success: true, eventId: data.id };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown calendar sync error';
    return { success: false, error: message };
  }
}

export async function fetchGoogleUserProfile(accessToken: string): Promise<{ email?: string; name?: string }> {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (res.ok) {
      const data = await res.json();
      return { email: data.email, name: data.name };
    }
  } catch {
    // Ignore profile fetch fail
  }
  return {};
}

function getGCalColorId(category: string): string {
  switch (category) {
    case 'deep_work':
      return '9'; // Blueberry
    case 'study':
      return '7'; // Peacock
    case 'health':
      return '10'; // Basil
    case 'admin':
      return '6'; // Tangerine
    case 'leisure':
      return '3'; // Grape
    default:
      return '8';
  }
}
