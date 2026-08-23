import { HabitItem, RoutineTask } from './types';

export const DEFAULT_HABITS: HabitItem[] = [
  {
    id: 'habit-1',
    name: '2 Hours Deep Work',
    category: 'deep_work',
    targetDays: 25,
    color: '#6366f1', // Indigo
    description: 'Uninterrupted creative & architectural coding',
  },
  {
    id: 'habit-2',
    name: 'DSA Practice',
    category: 'study',
    targetDays: 22,
    color: '#0ea5e9', // Sky
    description: 'Solve 2 algorithm problems and review patterns',
  },
  {
    id: 'habit-3',
    name: 'Workout & Fitness',
    category: 'health',
    targetDays: 20,
    color: '#10b981', // Emerald
    description: 'Strength training or 45m high-intensity cardio',
  },
  {
    id: 'habit-4',
    name: 'Reading (20 Pages)',
    category: 'study',
    targetDays: 26,
    color: '#f59e0b', // Amber
    description: 'Engineering systems, philosophy, or psychology',
  },
  {
    id: 'habit-5',
    name: 'Sleep Schedule (11 PM - 7 AM)',
    category: 'health',
    targetDays: 28,
    color: '#8b5cf6', // Violet
    description: 'Circadian alignment with no screens after 10:30 PM',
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
  },
  {
    id: 'task-2',
    title: 'Deep Work Block I: Core System Architecture',
    category: 'deep_work',
    startTime: '08:30',
    endTime: '11:00',
    status: 'completed',
    notes: 'High-leverage focus without notification interruptions',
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
  { id: 'deep_work', name: 'Deep Work', color: '#06b6d4', isDefault: true },
  { id: 'study', name: 'Study & Upskilling', color: '#6366f1', isDefault: true },
  { id: 'health', name: 'Health & Fitness', color: '#10b981', isDefault: true },
  { id: 'admin', name: 'Admin & Logistics', color: '#f59e0b', isDefault: true },
  { id: 'leisure', name: 'Recovery & Leisure', color: '#a855f7', isDefault: true },
];

export const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string; badge: string; hex: string }> = {
  deep_work: {
    bg: 'bg-cyan-50 dark:bg-cyan-950/40',
    text: 'text-cyan-700 dark:text-cyan-300',
    border: 'border-cyan-200 dark:border-cyan-800/60',
    badge: 'bg-cyan-100/80 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-200/60 dark:border-cyan-800/60',
    hex: '#06b6d4',
  },
  study: {
    bg: 'bg-indigo-50 dark:bg-indigo-950/40',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-200 dark:border-indigo-800/60',
    badge: 'bg-indigo-100/80 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60',
    hex: '#6366f1',
  },
  health: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200 dark:border-emerald-800/60',
    badge: 'bg-emerald-100/80 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60',
    hex: '#10b981',
  },
  admin: {
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-800/60',
    badge: 'bg-amber-100/80 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60',
    hex: '#f59e0b',
  },
  leisure: {
    bg: 'bg-purple-50 dark:bg-purple-950/40',
    text: 'text-purple-700 dark:text-purple-300',
    border: 'border-purple-200 dark:border-purple-800/60',
    badge: 'bg-purple-100/80 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/60',
    hex: '#a855f7',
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
  const color = custom?.color || '#38bdf8';
  const name = custom?.name || catId;

  return {
    name,
    hex: color,
    bg: 'bg-slate-100 dark:bg-slate-800/80',
    text: 'text-slate-800 dark:text-slate-200',
    border: 'border-slate-200 dark:border-slate-700',
    badge: 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700',
  };
}
