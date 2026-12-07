import { HabitItem, RoutineTask } from './types';

export const DEFAULT_HABITS: HabitItem[] = [
  {
    id: 'habit-1',
    name: '2 Hours Deep Work',
    category: 'deep_work',
    targetDays: 25,
    color: '#6366f1', // Indigo
    description: 'Uninterrupted creative & architectural coding',
    triggerAnchor: 'After morning coffee & schedule review',
    noZeroBaseline: '25 min single Pomodoro',
  },
  {
    id: 'habit-2',
    name: 'DSA Practice',
    category: 'study',
    targetDays: 22,
    color: '#0ea5e9', // Sky
    description: 'Solve 2 algorithm problems and review patterns',
    triggerAnchor: 'After Deep Work Block I',
    noZeroBaseline: '1 Easy LeetCode problem review',
  },
  {
    id: 'habit-3',
    name: 'Workout & Fitness',
    category: 'health',
    targetDays: 20,
    color: '#10b981', // Emerald
    description: 'Strength training or 45m high-intensity cardio',
    triggerAnchor: 'After afternoon work block',
    noZeroBaseline: '20 pushups & 20 bodyweight squats',
  },
  {
    id: 'habit-4',
    name: 'Reading (20 Pages)',
    category: 'study',
    targetDays: 26,
    color: '#f59e0b', // Amber
    description: 'Engineering systems, philosophy, or psychology',
    triggerAnchor: 'Before bedtime wind-down',
    noZeroBaseline: 'Read 5 pages',
  },
  {
    id: 'habit-5',
    name: 'Sleep Schedule (11 PM - 7 AM)',
    category: 'health',
    targetDays: 28,
    color: '#8b5cf6', // Violet
    description: 'Circadian alignment with no screens after 10:30 PM',
    triggerAnchor: 'After 10:30 PM device cutoff',
    noZeroBaseline: 'In bed with lights off by 11:30 PM',
  },
];

export const INITIAL_TODAY_TASKS: RoutineTask[] = [
  {
    id: 'task-1',
    title: 'Morning Routine & Cold Hydration',
    category: 'health',
    startTime: '07:00',
    endTime: '08:00',
    status: 'completed',
    notes: 'Sunlight exposure, electrolytes, dynamic stretching',
    isAnchorBlock: true,
  },
  {
    id: 'task-2',
    title: 'Deep Work Block I: Core System Architecture',
    category: 'deep_work',
    startTime: '08:30',
    endTime: '11:00',
    status: 'completed',
    notes: 'High-leverage focus without notification interruptions',
    isAnchorBlock: true,
  },
  {
    id: 'task-3',
    title: 'DSA & Algorithmic Problem Solving',
    category: 'study',
    startTime: '11:30',
    endTime: '13:00',
    status: 'in_progress',
    notes: 'Graph traversal & dynamic programming deep dive',
  },
  {
    id: 'task-4',
    title: 'Workout: Functional Strength & Core',
    category: 'health',
    startTime: '14:30',
    endTime: '16:00',
    status: 'planned',
    notes: 'Compound lifts + mobility work',
    isAnchorBlock: true,
  },
  {
    id: 'task-5',
    title: 'Deep Work Block II: Feature Execution',
    category: 'deep_work',
    startTime: '16:30',
    endTime: '18:30',
    status: 'planned',
    notes: 'Refinement and production quality checks',
  },
  {
    id: 'task-6',
    title: 'Administrative Clearing & Inbox Zero',
    category: 'admin',
    startTime: '19:00',
    endTime: '19:45',
    status: 'planned',
    notes: 'Calendar review for tomorrow, brief email triage',
  },
  {
    id: 'task-7',
    title: 'Night Reading & Wind-down',
    category: 'study',
    startTime: '21:30',
    endTime: '22:30',
    status: 'planned',
    notes: 'Physical book reading without blue light',
  },
];

export const MOTIVATIONAL_AFFIRMATIONS = [
  {
    quote: "Discipline is choosing between what you want now and what you want most.",
    author: "Abraham Lincoln",
    tag: "Discipline",
  },
  {
    quote: "We don't rise to the level of our expectations, we fall to the level of our training.",
    author: "Archilochus",
    tag: "Consistency",
  },
  {
    quote: "Small disciplines repeated with consistency every day lead to great achievements gained slowly over time.",
    author: "John C. Maxwell",
    tag: "Growth",
  },
  {
    quote: "Focus is a muscle. The more you protect your attention, the more powerful your creative output becomes.",
    author: "Deep Work Ethos",
    tag: "Focus",
  },
  {
    quote: "Action is the foundational key to all success.",
    author: "Pablo Picasso",
    tag: "Execution",
  },
  {
    quote: "Mastery requires patience, deliberate practice, and unwavering daily adherence to the fundamentals.",
    author: "Zenith Philosophy",
    tag: "Mastery",
  }
];

export interface CategoryMeta {
  name: string;
  hex: string;
  bg: string;
  text: string;
  border: string;
  badge: string;
}

export const DEFAULT_CATEGORIES: { id: string; name: string; color: string; isDefault: boolean }[] = [
  { id: 'deep_work', name: 'Deep Work', color: '#78b896', isDefault: true },
  { id: 'study', name: 'Study & Upskilling', color: '#e0a958', isDefault: true },
  { id: 'health', name: 'Health & Fitness', color: '#5c9c79', isDefault: true },
  { id: 'admin', name: 'Admin & Logistics', color: '#9c9689', isDefault: true },
  { id: 'leisure', name: 'Recovery & Leisure', color: '#b97c52', isDefault: true },
];

export const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string; badge: string; hex: string }> = {
  deep_work: {
    bg: 'bg-[var(--accent-primary-soft)]',
    text: 'text-[var(--accent-primary)]',
    border: 'border-[var(--accent-primary)]/30',
    badge: 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30',
    hex: '#78b896',
  },
  study: {
    bg: 'bg-[var(--accent-amber-soft)]',
    text: 'text-[var(--accent-amber)]',
    border: 'border-[var(--accent-amber)]/30',
    badge: 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/30',
    hex: '#e0a958',
  },
  health: {
    bg: 'bg-emerald-500/10',
    text: 'text-[var(--accent-primary)]',
    border: 'border-[var(--accent-primary)]/25',
    badge: 'bg-emerald-500/10 text-[var(--accent-primary)] border border-[var(--accent-primary)]/25',
    hex: '#5c9c79',
  },
  admin: {
    bg: 'bg-[var(--bg-inset)]',
    text: 'text-[var(--text-secondary)]',
    border: 'border-[var(--border-hairline)]',
    badge: 'bg-[var(--bg-inset)] text-[var(--text-secondary)] border border-[var(--border-hairline)]',
    hex: '#9c9689',
  },
  leisure: {
    bg: 'bg-[var(--accent-amber-soft)]',
    text: 'text-[var(--accent-amber)]',
    border: 'border-[var(--accent-amber)]/25',
    badge: 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/25',
    hex: '#b97c52',
  }
};

/**
 * Dynamically resolves category styles, supporting custom user categories with hex codes.
 */
export function getCategoryStyle(catId: string, customCategories?: { id: string; name: string; color: string }[]): CategoryMeta {
  if (CATEGORY_COLORS[catId]) {
    const presetNames: Record<string, string> = {
      deep_work: 'Deep Work',
      study: 'Study & Upskilling',
      health: 'Health & Fitness',
      admin: 'Admin & Logistics',
      leisure: 'Recovery & Leisure',
    };
    return {
      name: presetNames[catId] || catId,
      ...CATEGORY_COLORS[catId],
    };
  }

  const custom = customCategories?.find((c) => c.id === catId);
  const color = custom?.color || '#78b896';
  const name = custom?.name || catId;

  return {
    name,
    hex: color,
    bg: 'bg-[var(--bg-inset)]',
    text: 'text-[var(--text-primary)]',
    border: 'border-[var(--border-hairline)]',
    badge: 'bg-[var(--bg-inset)] text-[var(--text-primary)] border border-[var(--border-strong)]',
  };
}
