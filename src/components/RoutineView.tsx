import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RoutineTask, TaskCategory, TaskStatus } from '../types';
import { 
  Plus, 
  Sparkles, 
  Trash2, 
  GripVertical, 
  Clock, 
  CalendarPlus, 
  Star, 
  CheckCircle2, 
  AlertCircle, 
  Timer, 
  Brain, 
  Zap, 
  Radio, 
  ArrowRight, 
  Play, 
  Download, 
  ExternalLink, 
  ChevronDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Layers,
  CalendarDays,
  Check,
  RotateCcw,
  Sliders,
  CalendarClock,
  Compass,
  ArrowUpRight,
  Pencil
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { CATEGORY_COLORS } from '../data';
import { 
  formatTime12h, 
  calculateDurationHours, 
  isTimeInBlock, 
  getTimeProgressPercent, 
  getMinutesUntil,
  parseYMDToLocalDate,
  formatLocalDateToYMD,
  formatYMDToDisplay,
  getTodayYMD,
  addDaysToYMD
} from '../lib/utils';
import { 
  createGoogleCalendarEvent, 
  exportTasksToICS, 
  getGoogleCalendarWebUrl 
} from '../services/calendarService';
import { playHapticClick } from '../services/soundService';
import { TiltCard } from './motion/TiltCard';
import { AnimatedCounter } from './motion/AnimatedCounter';

export interface RoutinePreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  tasks: Omit<RoutineTask, 'id' | 'syncedToGCal' | 'gcalEventId'>[];
}

export const ROUTINE_PRESETS: RoutinePreset[] = [
  {
    id: 'deep-work',
    name: 'Deep Work Sprint Protocol',
    description: 'High cognitive output morning blocks + strategic afternoon wrap-up',
    icon: '⚡',
    tasks: [
      { title: 'Morning Deep Focus Block (Core High-Value Problem)', startTime: '09:00', endTime: '11:30', category: 'deep_work', status: 'planned', notes: 'Zero notifications, monk mode' },
      { title: 'Cognitive Reset & Nutritious Lunch', startTime: '11:30', endTime: '12:30', category: 'health', status: 'planned', notes: 'Hydration and outdoor walk' },
      { title: 'Execution & Architecture Coding Sprint', startTime: '12:30', endTime: '15:00', category: 'deep_work', status: 'planned', notes: 'Feature implementation and tests' },
      { title: 'Async Communication & Email Triage', startTime: '15:15', endTime: '16:15', category: 'admin', status: 'planned', notes: 'Clear inbox and update pull requests' },
      { title: 'Daily Debrief & Tomorrow Planning', startTime: '16:30', endTime: '17:00', category: 'study', status: 'planned', notes: 'Log wins and align priorities' },
    ]
  },
  {
    id: 'standard-9to5',
    name: 'Standard 9-to-5 Professional',
    description: 'Balanced workday with planned breaks and sync periods',
    icon: '💼',
    tasks: [
      { title: 'Daily Kickoff & Standup Sync', startTime: '09:00', endTime: '09:30', category: 'admin', status: 'planned', notes: 'Review sprint board' },
      { title: 'Priority Project Execution', startTime: '09:30', endTime: '12:00', category: 'deep_work', status: 'planned', notes: 'Primary focus sprint' },
      { title: 'Lunch & Screen Break', startTime: '12:00', endTime: '13:00', category: 'health', status: 'planned', notes: 'Rest eyes and recharge' },
      { title: 'Collaborative Syncs & Reviews', startTime: '13:00', endTime: '15:00', category: 'admin', status: 'planned', notes: 'Team discussions and code review' },
      { title: 'Secondary Focus Block', startTime: '15:15', endTime: '17:00', category: 'deep_work', status: 'planned', notes: 'Refactoring and documentation' },
    ]
  },
  {
    id: 'weekend-recharge',
    name: 'Weekend Growth & Recharge',
    description: 'Wellness, learning, creative hobbies, and recovery',
    icon: '🌿',
    tasks: [
      { title: 'Morning Movement & Mindfulness', startTime: '08:30', endTime: '09:30', category: 'health', status: 'planned', notes: 'Yoga or outdoor run' },
      { title: 'Reading & Skill Upskilling Block', startTime: '10:00', endTime: '12:00', category: 'study', status: 'planned', notes: 'Books, technical papers or courses' },
      { title: 'Healthy Lunch & Leisure', startTime: '12:00', endTime: '13:30', category: 'health', status: 'planned', notes: 'Relax and recharge' },
      { title: 'Creative Hobby & Crafting Sprint', startTime: '14:00', endTime: '16:30', category: 'leisure', status: 'planned', notes: 'Side project or creative pursuit' },
      { title: 'Weekly Review & Mental Reset', startTime: '17:30', endTime: '18:15', category: 'study', status: 'planned', notes: 'Reflect on accomplishments' },
    ]
  },
  {
    id: 'exam-crunch',
    name: 'Hyper-Focus Study / Crunch Block',
    description: 'Spaced repetition, mock testing, and active recall blocks',
    icon: '🎯',
    tasks: [
      { title: 'Active Recall & Key Concept Synthesis', startTime: '08:30', endTime: '10:30', category: 'study', status: 'planned', notes: 'Flashcards and Feynman technique' },
      { title: 'Problem Solving & Practice Tests', startTime: '11:00', endTime: '13:00', category: 'deep_work', status: 'planned', notes: 'Past papers and tough problem sets' },
      { title: 'Fuel & Brain Recovery Break', startTime: '13:00', endTime: '14:00', category: 'health', status: 'planned', notes: 'High-protein meal and fresh air' },
      { title: 'Mistake Analysis & Targeted Review', startTime: '14:30', endTime: '16:30', category: 'study', status: 'planned', notes: 'Identify blind spots' },
      { title: 'Summary Cheat Sheet Compilation', startTime: '17:00', endTime: '18:00', category: 'admin', status: 'planned', notes: 'Distill key takeaways' },
    ]
  }
];

interface RoutineViewProps {
  currentDate: string;
  tasks: RoutineTask[];
  allTasks?: Record<string, RoutineTask[]>;
  onUpdateTasks: (tasks: RoutineTask[]) => void;
  onUpdateTasksForDate?: (date: string, tasks: RoutineTask[]) => void;
  onDateChange?: (newDate: string) => void;
  onCopyDaySchedule?: (sourceDate: string, targetDate: string) => void;
  onClearTodayTasks?: () => void;
  onClearTasksForDate?: (date: string) => void;
  onClearAllRoutines?: () => void;
  focusRating: number;
  onUpdateRating: (rating: number) => void;
  gcalToken: string | null;
  onTriggerGCalConnect: () => void;
  highContrast: boolean;
  onOpenFocusTimer?: (taskId?: string) => void;
  autoScheduleEnabled?: boolean;
  onToggleAutoSchedule?: (enabled: boolean) => void;
}

export const RoutineView: React.FC<RoutineViewProps> = ({
  currentDate,
  tasks = [],
  allTasks = {},
  onUpdateTasks,
  onUpdateTasksForDate,
  onDateChange,
  onCopyDaySchedule,
  onClearTodayTasks,
  onClearTasksForDate,
  onClearAllRoutines,
  focusRating = 4,
  onUpdateRating,
  gcalToken,
  onTriggerGCalConnect,
  highContrast,
  onOpenFocusTimer,
  autoScheduleEnabled = true,
  onToggleAutoSchedule,
}) => {
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  // View Mode: Single Day Focus or 7-Day Week Matrix
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');

  // Modals & Menus
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [clearTargetDate, setClearTargetDate] = useState<string>(currentDate);
  const [clearScope, setClearScope] = useState<'day' | 'all'>('day');
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isPresetsMenuOpen, setIsPresetsMenuOpen] = useState(false);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);

  // New task form state
  const [targetDateForNewTask, setTargetDateForNewTask] = useState(currentDate);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<TaskCategory>('deep_work');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('11:00');
  const [newTaskNotes, setNewTaskNotes] = useState('');

  // Edit task form state
  const [editingTask, setEditingTask] = useState<RoutineTask | null>(null);
  const [editingOriginDate, setEditingOriginDate] = useState<string>(currentDate);
  const [editTargetDate, setEditTargetDate] = useState<string>(currentDate);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskCategory, setEditTaskCategory] = useState<TaskCategory>('deep_work');
  const [editStartTime, setEditStartTime] = useState('09:00');
  const [editEndTime, setEditEndTime] = useState('11:00');
  const [editTaskStatus, setEditTaskStatus] = useState<TaskStatus>('planned');
  const [editTaskNotes, setEditTaskNotes] = useState('');

  // Copy schedule target date & multi-day selection
  const [copyTargetDate, setCopyTargetDate] = useState(() => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [copyToMultipleDays, setCopyToMultipleDays] = useState<'single' | 'workdays' | 'weekend'>('single');

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);

  // Keep targetDateForNewTask synced with currentDate when currentDate changes
  useEffect(() => {
    setTargetDateForNewTask(currentDate);
    const tomorrowStr = addDaysToYMD(currentDate, 1);
    setCopyTargetDate(tomorrowStr);
  }, [currentDate]);

  // Live real-time clock ticker
  const [nowDate, setNowDate] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const todayDateStr = useMemo(() => getTodayYMD(), [nowDate]);
  const isToday = currentDate === todayDateStr;
  const isFutureDate = currentDate > todayDateStr;
  const daysDifferenceFromToday = useMemo(() => {
    const currentMs = parseYMDToLocalDate(currentDate).getTime();
    const todayMs = parseYMDToLocalDate(todayDateStr).getTime();
    return Math.round((currentMs - todayMs) / (1000 * 60 * 60 * 24));
  }, [currentDate, todayDateStr]);

  const currentHHMM = `${nowDate.getHours().toString().padStart(2, '0')}:${nowDate.getMinutes().toString().padStart(2, '0')}`;
  const currentTimeString12h = nowDate.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  // Calculate 7-day week window (Monday to Sunday) around currentDate
  const weekDays = useMemo(() => {
    const curr = parseYMDToLocalDate(currentDate);
    const day = curr.getDay(); // 0 is Sunday, 1 is Monday...
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    const monday = new Date(curr);
    monday.setDate(curr.getDate() + diffToMonday);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = formatLocalDateToYMD(d);
      const dayTasks = dateStr === currentDate ? safeTasks : (allTasks[dateStr] || []);
      const completed = dayTasks.filter((t) => t.status === 'completed').length;
      
      const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      
      days.push({
        dateStr,
        dayName: dayNames[d.getDay()],
        dayNumber: d.getDate(),
        monthName: monthNames[d.getMonth()],
        isToday: dateStr === todayDateStr,
        isFuture: dateStr > todayDateStr,
        isSelected: dateStr === currentDate,
        taskCount: dayTasks.length,
        completedCount: completed,
        tasks: dayTasks,
      });
    }
    return days;
  }, [currentDate, safeTasks, allTasks, todayDateStr]);

  // Real-time Auto-Schedule Processor for current date (only applies when viewing today)
  useEffect(() => {
    if (!autoScheduleEnabled || safeTasks.length === 0 || !isToday) return;

    let hasChanges = false;
    const updated = safeTasks.map((t) => {
      const isCurrentlyActive = isTimeInBlock(currentHHMM, t.startTime, t.endTime);
      if (isCurrentlyActive && t.status === 'planned') {
        hasChanges = true;
        return { ...t, status: 'in_progress' as TaskStatus };
      }
      return t;
    });

    if (hasChanges) {
      onUpdateTasks(updated);
    }
  }, [currentHHMM, autoScheduleEnabled, safeTasks.length, isToday]);

  // Find active in-progress task & next upcoming task
  const activeTask = isToday
    ? safeTasks.find((t) => isTimeInBlock(currentHHMM, t.startTime, t.endTime) || t.status === 'in_progress')
    : undefined;
  
  const upcomingTask = isToday
    ? safeTasks.find((t) => {
        const [sH, sM] = t.startTime.split(':').map(Number);
        const startMins = sH * 60 + sM;
        const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
        return startMins > nowMins && t.status !== 'completed';
      })
    : safeTasks[0];

  // Calculate execution score
  const totalTasks = safeTasks.length;
  const completedTasks = safeTasks.filter((t) => t.status === 'completed').length;
  const executionScore = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Trigger celebration confetti
  const triggerConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
    });
  };

  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    playHapticClick(newStatus === 'completed' ? 'thock' : 'crisp');
    const updated = safeTasks.map((t) => {
      if (t.id === taskId) {
        return { ...t, status: newStatus };
      }
      return t;
    });
    onUpdateTasks(updated);

    if (newStatus === 'completed') {
      const newCompleted = updated.filter((t) => t.status === 'completed').length;
      if (newCompleted === updated.length && updated.length > 0) {
        triggerConfetti();
      }
    }
  };

  const handleDeleteTask = (taskId: string) => {
    playHapticClick('crisp');
    onUpdateTasks(safeTasks.filter((t) => t.id !== taskId));
  };

  // Open Edit Task Modal
  const handleOpenEditModal = (task: RoutineTask, originDate: string = currentDate) => {
    playHapticClick('crisp');
    setEditingTask(task);
    setEditingOriginDate(originDate);
    setEditTargetDate(originDate);
    setEditTaskTitle(task.title);
    setEditTaskCategory(task.category);
    setEditStartTime(task.startTime);
    setEditEndTime(task.endTime);
    setEditTaskStatus(task.status);
    setEditTaskNotes(task.notes || '');
  };

  const handleCloseEditModal = () => {
    setEditingTask(null);
  };

  // Save edited task
  const handleSaveEditedTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTaskTitle.trim()) return;
    playHapticClick('thock');

    const updatedTask: RoutineTask = {
      ...editingTask,
      title: editTaskTitle.trim(),
      category: editTaskCategory,
      startTime: editStartTime,
      endTime: editEndTime,
      status: editTaskStatus,
      notes: editTaskNotes.trim() || undefined,
    };

    // If target date is unchanged
    if (editTargetDate === editingOriginDate) {
      if (editTargetDate === currentDate) {
        const updated = safeTasks.map((t) => (t.id === editingTask.id ? updatedTask : t));
        onUpdateTasks(updated);
      } else if (onUpdateTasksForDate) {
        const existing = allTasks[editTargetDate] || [];
        const updated = existing.map((t) => (t.id === editingTask.id ? updatedTask : t));
        onUpdateTasksForDate(editTargetDate, updated);
      }
    } else {
      // Date changed: remove from old date and append to new date
      if (editingOriginDate === currentDate) {
        onUpdateTasks(safeTasks.filter((t) => t.id !== editingTask.id));
      } else if (onUpdateTasksForDate) {
        const originExisting = allTasks[editingOriginDate] || [];
        onUpdateTasksForDate(editingOriginDate, originExisting.filter((t) => t.id !== editingTask.id));
      }

      if (editTargetDate === currentDate) {
        onUpdateTasks([...safeTasks, updatedTask]);
      } else if (onUpdateTasksForDate) {
        const targetExisting = allTasks[editTargetDate] || [];
        onUpdateTasksForDate(editTargetDate, [...targetExisting, updatedTask]);
      }
    }

    setEditingTask(null);
  };

  const handleDeleteFromEditModal = () => {
    if (!editingTask) return;
    playHapticClick('crisp');
    if (editingOriginDate === currentDate) {
      onUpdateTasks(safeTasks.filter((t) => t.id !== editingTask.id));
    } else if (onUpdateTasksForDate) {
      const existing = allTasks[editingOriginDate] || [];
      onUpdateTasksForDate(editingOriginDate, existing.filter((t) => t.id !== editingTask.id));
    }
    setEditingTask(null);
  };

  // Add Task to targeted date
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    playHapticClick('thock');

    const newTask: RoutineTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newTaskTitle.trim(),
      category: newTaskCategory,
      startTime: newStartTime,
      endTime: newEndTime,
      status: 'planned',
      notes: newTaskNotes.trim() || undefined,
    };

    if (targetDateForNewTask === currentDate) {
      onUpdateTasks([...safeTasks, newTask]);
    } else if (onUpdateTasksForDate) {
      const existing = allTasks[targetDateForNewTask] || [];
      onUpdateTasksForDate(targetDateForNewTask, [...existing, newTask]);
    }

    setNewTaskTitle('');
    setNewTaskNotes('');
    setIsAddModalOpen(false);
  };

  // Apply Routine Preset to current date
  const handleApplyPreset = (preset: RoutinePreset) => {
    playHapticClick('thock');
    const generatedTasks: RoutineTask[] = preset.tasks.map((pt, idx) => ({
      ...pt,
      id: `preset-${preset.id}-${Date.now()}-${idx}`,
      status: 'planned' as const,
    }));

    onUpdateTasks(generatedTasks);
    setIsPresetsMenuOpen(false);
    triggerConfetti();
  };

  // Date Navigation handlers
  const handleJumpToToday = () => {
    playHapticClick('crisp');
    if (onDateChange) onDateChange(todayDateStr);
  };

  const handleJumpToTomorrow = () => {
    playHapticClick('crisp');
    const newDateStr = addDaysToYMD(todayDateStr, 1);
    if (onDateChange) onDateChange(newDateStr);
  };

  const handleJumpToNextMonday = () => {
    playHapticClick('crisp');
    const d = parseYMDToLocalDate(todayDateStr);
    const day = d.getDay();
    const daysUntilNextMonday = ((1 + 7 - day) % 7) || 7;
    const newDateStr = addDaysToYMD(todayDateStr, daysUntilNextMonday);
    if (onDateChange) onDateChange(newDateStr);
  };

  const handlePrevDay = () => {
    playHapticClick('crisp');
    const newDateStr = addDaysToYMD(currentDate, -1);
    if (onDateChange) onDateChange(newDateStr);
  };

  const handleNextDay = () => {
    playHapticClick('crisp');
    const newDateStr = addDaysToYMD(currentDate, 1);
    if (onDateChange) onDateChange(newDateStr);
  };

  const handlePrevWeek = () => {
    playHapticClick('crisp');
    const newDateStr = addDaysToYMD(currentDate, -7);
    if (onDateChange) onDateChange(newDateStr);
  };

  const handleNextWeek = () => {
    playHapticClick('crisp');
    const newDateStr = addDaysToYMD(currentDate, 7);
    if (onDateChange) onDateChange(newDateStr);
  };

  // Perform Copy Day Schedule
  const handleConfirmCopySchedule = () => {
    if (copyToMultipleDays === 'single') {
      if (onCopyDaySchedule) {
        onCopyDaySchedule(currentDate, copyTargetDate);
      }
    } else if (copyToMultipleDays === 'workdays' && onUpdateTasksForDate) {
      // Copy to next 5 weekdays
      for (let i = 1; i <= 5; i++) {
        const targetDate = addDaysToYMD(currentDate, i);
        const dayOfWeek = parseYMDToLocalDate(targetDate).getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) { // Mon-Fri
          const cloned: RoutineTask[] = safeTasks.map((t) => ({
            ...t,
            id: `clone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            status: 'planned' as const,
          }));
          onUpdateTasksForDate(targetDate, cloned);
        }
      }
    } else if (copyToMultipleDays === 'weekend' && onUpdateTasksForDate) {
      // Copy to upcoming Saturday & Sunday
      for (let i = 1; i <= 7; i++) {
        const targetDate = addDaysToYMD(currentDate, i);
        const dayOfWeek = parseYMDToLocalDate(targetDate).getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) {
          const cloned: RoutineTask[] = safeTasks.map((t) => ({
            ...t,
            id: `clone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            status: 'planned' as const,
          }));
          onUpdateTasksForDate(targetDate, cloned);
        }
      }
    }
    setIsCopyModalOpen(false);
    triggerConfetti();
  };

  // Open Clear Routine Modal with specific target date and scope
  const handleOpenClearModal = (targetDate: string = currentDate, scope: 'day' | 'all' = 'day') => {
    playHapticClick('thock');
    setClearTargetDate(targetDate);
    setClearScope(scope);
    setIsClearModalOpen(true);
  };

  // Perform Clear Day Routine
  const handleConfirmClearRoutine = () => {
    playHapticClick('thock');
    if (clearScope === 'all') {
      if (onClearAllRoutines) {
        onClearAllRoutines();
      } else if (onClearTasksForDate) {
        onClearTasksForDate(currentDate);
      } else if (onClearTodayTasks) {
        onClearTodayTasks();
      }
    } else {
      const dateToClear = clearTargetDate || currentDate;
      if (onClearTasksForDate) {
        onClearTasksForDate(dateToClear);
      } else if (dateToClear === currentDate && onClearTodayTasks) {
        onClearTodayTasks();
      } else if (onUpdateTasksForDate) {
        onUpdateTasksForDate(dateToClear, []);
      }
    }
    setIsClearModalOpen(false);
  };

  // Drag and drop task sorting
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const items = [...safeTasks];
    const draggedItem = items[draggedIndex];
    items.splice(draggedIndex, 1);
    items.splice(index, 0, draggedItem);
    setDraggedIndex(index);
    onUpdateTasks(items);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  // ICS Export
  const handleDownloadICS = () => {
    playHapticClick('crisp');
    exportTasksToICS(currentDate, safeTasks);
    setIsExportMenuOpen(false);
  };

  // Web Calendar Open
  const handleOpenGoogleCalendarWeb = () => {
    playHapticClick('crisp');
    if (safeTasks.length > 0) {
      const url = getGoogleCalendarWebUrl(currentDate, safeTasks[0]);
      window.open(url, '_blank');
    }
    setIsExportMenuOpen(false);
  };

  // Single Task Calendar Sync
  const handleSyncTaskToGCal = async (task: RoutineTask) => {
    playHapticClick('crisp');
    if (!gcalToken) {
      onTriggerGCalConnect();
      return;
    }

    setSyncStatus(`Syncing "${task.title}" to Google Calendar...`);
    const res = await createGoogleCalendarEvent(gcalToken, task, currentDate);
    if (res.success) {
      const updated = safeTasks.map((t) =>
        t.id === task.id ? { ...t, syncedToGCal: true, gcalEventId: res.eventId } : t
      );
      onUpdateTasks(updated);
      setSyncStatus(`Successfully synced to Google Calendar!`);
    } else {
      setSyncStatus(`Sync failed: ${res.error}`);
    }
    setTimeout(() => setSyncStatus(null), 3500);
  };

  // Sync All routine blocks to Google Calendar
  const handleSyncAllToGCal = async () => {
    playHapticClick('thock');
    if (!gcalToken) {
      onTriggerGCalConnect();
      return;
    }
    setIsSyncingAll(true);
    setSyncStatus(`Syncing ${safeTasks.length} routine blocks to your Google Calendar...`);

    let count = 0;
    const updated = [...safeTasks];
    for (let i = 0; i < updated.length; i++) {
      const task = updated[i];
      const res = await createGoogleCalendarEvent(gcalToken, task, currentDate);
      if (res.success) {
        updated[i] = { ...task, syncedToGCal: true, gcalEventId: res.eventId };
        count++;
      }
    }
    onUpdateTasks(updated);
    setIsSyncingAll(false);
    setSyncStatus(`Successfully created ${count} events in Google Calendar!`);
    setTimeout(() => setSyncStatus(null), 4000);
  };

  // SVG Progress Ring calculations
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (executionScore / 100) * circumference;

  // Format active date display
  const activeDateFormatted = useMemo(() => {
    const d = new Date(currentDate);
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }, [currentDate]);

  return (
    <div className="space-y-6">
      {/* 1. DAY-WISE SCHEDULING INTERACTIVE RIBBON */}
      <TiltCard tiltIntensity={4} highContrast={highContrast}>
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-[#0b162c] to-slate-900 border border-cyan-500/20 rounded-2xl shadow-xl text-white space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-cyan-900/50">
                <CalendarDays className="w-4.5 h-4.5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                    <span>Day-Wise Schedule Navigator</span>
                  </h3>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold">
                    {activeDateFormatted}
                  </span>
                  {isFutureDate && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-semibold flex items-center gap-1">
                      <CalendarClock className="w-3 h-3" />
                      +{daysDifferenceFromToday} {daysDifferenceFromToday === 1 ? 'day' : 'days'} ahead
                    </span>
                  )}
                  {isToday && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold">
                      Current Day
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Browse past, present, or plan future routine time blocks directly
                </p>
              </div>
            </div>

            {/* Quick Navigation Controls & Mode Switcher */}
            <div className="flex items-center gap-2 flex-wrap lg:flex-nowrap">
              {/* Quick Jump Shortcuts */}
              <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={handleJumpToToday}
                  className={`px-2 py-1 rounded-lg font-semibold transition-all ${
                    isToday ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-500/50' : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Jump to Today"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={handleJumpToTomorrow}
                  className="px-2 py-1 rounded-lg font-semibold text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-all"
                  title="Jump to Tomorrow"
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  onClick={handleJumpToNextMonday}
                  className="px-2 py-1 rounded-lg font-semibold text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-all hidden sm:inline-block"
                  title="Jump to Next Monday"
                >
                  Next Mon
                </button>
              </div>

              {/* Day & Week Step Buttons */}
              <div className="flex items-center bg-slate-800/80 rounded-xl p-0.5 border border-slate-700">
                <button
                  type="button"
                  onClick={handlePrevWeek}
                  className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-700/60 rounded-lg transition-colors"
                  title="Previous Week (-7 days)"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handlePrevDay}
                  className="p-1.5 text-slate-300 hover:text-cyan-400 hover:bg-slate-700/60 rounded-lg transition-colors"
                  title="Previous Day (-1 day)"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextDay}
                  className="p-1.5 text-slate-300 hover:text-cyan-400 hover:bg-slate-700/60 rounded-lg transition-colors"
                  title="Next Day (+1 day)"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextWeek}
                  className="p-1.5 text-slate-400 hover:text-cyan-300 hover:bg-slate-700/60 rounded-lg transition-colors"
                  title="Next Week (+7 days)"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Direct Date Picker */}
              <div className="relative">
                <input
                  type="date"
                  value={currentDate}
                  onChange={(e) => {
                    if (e.target.value && onDateChange) {
                      playHapticClick('crisp');
                      onDateChange(e.target.value);
                    }
                  }}
                  className="bg-slate-800/90 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-cyan-500 transition-colors cursor-pointer"
                  title="Jump to any specific date in the future or past"
                />
              </div>

              {/* Single Day vs. 7-Day Week Matrix Toggle */}
              <div className="flex items-center bg-slate-950/80 p-0.5 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => { playHapticClick('crisp'); setViewMode('day'); }}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    viewMode === 'day'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Single Day Deep Focus View"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Day View</span>
                </button>
                <button
                  type="button"
                  onClick={() => { playHapticClick('crisp'); setViewMode('week'); }}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    viewMode === 'week'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="7-Day Multi-Day Week Schedule Matrix"
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>7-Day Week Matrix</span>
                </button>
              </div>
            </div>
          </div>

          {/* 7-DAY INTERACTIVE SCHEDULE STRIP */}
          <div className="grid grid-cols-7 gap-2 overflow-x-auto no-scrollbar pt-1">
            {weekDays.map((day) => (
              <motion.button
                key={day.dateStr}
                type="button"
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  if (onDateChange) {
                    playHapticClick('thock');
                    onDateChange(day.dateStr);
                  }
                }}
                className={`p-2.5 rounded-xl text-center border transition-all flex flex-col items-center justify-between min-w-[75px] relative ${
                  day.isSelected
                    ? 'bg-gradient-to-b from-cyan-500/25 to-blue-600/30 border-cyan-400 text-white shadow-lg shadow-cyan-950/80 ring-2 ring-cyan-400/40'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 text-slate-300 hover:bg-slate-800/80'
                }`}
              >
                {day.isToday && (
                  <span className="absolute -top-1.5 px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-emerald-500 text-slate-950 shadow-xs">
                    TODAY
                  </span>
                )}
                
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  {day.dayName}
                </span>
                
                <span className={`text-base font-extrabold font-mono my-0.5 block ${day.isSelected ? 'text-cyan-300' : 'text-slate-100'}`}>
                  {day.dayNumber}
                </span>

                <div className="mt-1 flex items-center justify-center gap-1">
                  <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                    day.taskCount > 0
                      ? day.completedCount === day.taskCount
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/60'
                      : day.isFuture
                      ? 'bg-indigo-950/60 text-indigo-300 border border-indigo-900/40'
                      : 'bg-slate-800/80 text-slate-500'
                  }`}>
                    {day.taskCount > 0 ? `${day.completedCount}/${day.taskCount}` : day.isFuture ? 'Plan' : '0 blocks'}
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </TiltCard>

      {/* FUTURE DATE PLANNING BANNER (Displayed when viewing an upcoming date) */}
      {isFutureDate && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/80 via-slate-900/90 to-indigo-950/80 border border-indigo-500/30 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg shadow-indigo-950/40"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 flex items-center justify-center">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Future Planning Mode
                </span>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.2 rounded-md bg-indigo-900/60 text-indigo-200 border border-indigo-800">
                  {daysDifferenceFromToday} days from today
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Design and organize time blocks ahead of time for <strong className="text-white font-semibold">{activeDateFormatted}</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <button
              type="button"
              onClick={() => {
                if (onCopyDaySchedule) {
                  onCopyDaySchedule(todayDateStr, currentDate);
                  triggerConfetti();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-indigo-600/80 hover:bg-indigo-500 text-white rounded-xl shadow-sm transition-all"
              title="Copy today's current routine into this future date"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Clone Today's Routine</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPresetsMenuOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl transition-all"
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Apply Preset</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* 2. REAL-TIME LIVE TRACKER & TIME ENGINE BANNER (Only on Today) */}
      {isToday && (
        <TiltCard
          tiltIntensity={6}
          glowBorder={true}
          glowColor="cyan"
          highContrast={highContrast}
        >
          <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900/95 via-[#0b1329]/95 to-slate-900/95 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center font-mono text-xs font-bold shadow-xs">
                <Radio className="w-5 h-5 animate-pulse text-cyan-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                    Live Time Tracker
                  </span>
                  <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-200">
                    {currentTimeString12h}
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-medium mt-1">
                  {activeTask ? (
                    <span>
                      Active Now: <strong className="text-emerald-400 font-bold">{activeTask.title}</strong> ({formatTime12h(activeTask.startTime)} - {formatTime12h(activeTask.endTime)})
                    </span>
                  ) : upcomingTask ? (
                    <span>
                      Next Up: <strong className="text-cyan-300 font-bold">{upcomingTask.title}</strong> in {getMinutesUntil(currentHHMM, upcomingTask.startTime)} mins
                    </span>
                  ) : (
                    'All scheduled blocks for the day have finished.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end flex-wrap">
              {onToggleAutoSchedule && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => { playHapticClick('crisp'); onToggleAutoSchedule(!autoScheduleEnabled); }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border shadow-xs ${
                    autoScheduleEnabled
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-800/90 border-slate-700 text-slate-400'
                  }`}
                  title="Automatically transition task status based on current time"
                >
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Auto-Progress: {autoScheduleEnabled ? 'ON' : 'OFF'}</span>
                </motion.button>
              )}

              {onOpenFocusTimer && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => { playHapticClick('thock'); onOpenFocusTimer(activeTask?.id); }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 text-white shadow-md shadow-cyan-500/20 transition-all"
                >
                  <Brain className="w-4 h-4" />
                  <span>Focus Timer</span>
                </motion.button>
              )}
            </div>
          </div>
        </TiltCard>
      )}

      {/* 3. EXECUTION SCORE & SCHEDULING ACTION TOOLBAR */}
      <TiltCard
        tiltIntensity={6}
        highContrast={highContrast}
        interactive={false}
      >
        <div className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            {/* Progress Ring & Score */}
            <div className="flex items-center gap-5">
              <div className="relative flex items-center justify-center">
                <svg width="100" height="100" className="transform -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-slate-100 dark:text-slate-800/90 fill-none"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="text-cyan-500 dark:text-cyan-400 transition-all duration-700 ease-out fill-none drop-shadow-[0_0_8px_rgba(6,182,212,0.4)]"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="font-extrabold text-xl font-mono text-slate-900 dark:text-white">
                    <AnimatedCounter value={executionScore} suffix="%" />
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {isFutureDate ? 'Planned Execution Outline' : 'Daily Execution Score'}
                  </h2>
                  {executionScore === 100 && totalTasks > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-500 border border-amber-400/40 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Flawless
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {isFutureDate
                    ? `${totalTasks} blocks scheduled in advance • ${activeDateFormatted}`
                    : `${completedTasks} of ${totalTasks} blocks executed • ${activeDateFormatted}`}
                </p>
              </div>
            </div>

            {/* Actions: Presets, Copy Day, Export, Clear */}
            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-start md:justify-end">
              {/* Routine Presets Dropdown */}
              <div className="relative">
                <motion.button
                  onClick={() => { playHapticClick('crisp'); setIsPresetsMenuOpen(!isPresetsMenuOpen); }}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 transition-colors shadow-xs"
                  title="Apply standard routine templates and protocols"
                >
                  <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Routine Presets</span>
                  <ChevronDown className="w-3 h-3 text-indigo-400" />
                </motion.button>

                <AnimatePresence>
                  {isPresetsMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 5 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 5 }}
                      className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl z-30 p-2 space-y-1.5 text-left"
                    >
                      <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                        Choose Schedule Template
                      </div>
                      {ROUTINE_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyPreset(preset)}
                          className="w-full flex items-start gap-2.5 p-2 text-xs font-medium text-slate-200 hover:bg-slate-800/90 rounded-xl transition-colors text-left"
                        >
                          <span className="text-base shrink-0 mt-0.5">{preset.icon}</span>
                          <div>
                            <span className="font-bold text-slate-100 block">{preset.name}</span>
                            <span className="text-[10px] text-slate-400 leading-tight block mt-0.5">{preset.description}</span>
                          </div>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Copy Schedule to Target Date */}
              <motion.button
                onClick={() => { playHapticClick('crisp'); setIsCopyModalOpen(true); }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 border border-slate-300/80 dark:border-slate-700 transition-colors shadow-xs"
                title="Copy schedule to tomorrow or future dates"
              >
                <Copy className="w-3.5 h-3.5 text-cyan-500" />
                <span>Copy Schedule...</span>
              </motion.button>

              {/* Export / Sync Calendar Dropdown */}
              <div className="relative">
                <motion.button
                  id="btn-export-calendar-menu"
                  onClick={() => { playHapticClick('crisp'); setIsExportMenuOpen(!isExportMenuOpen); }}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 border border-slate-300/80 dark:border-slate-700 transition-colors shadow-xs"
                  title="Export or Sync schedule with calendar"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-cyan-500" />
                  <span>Export</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </motion.button>

                <AnimatePresence>
                  {isExportMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 5 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 5 }}
                      className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-700 rounded-2xl shadow-xl z-30 p-1.5 space-y-1"
                    >
                      <button
                        type="button"
                        onClick={handleDownloadICS}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 rounded-xl transition-colors text-left"
                      >
                        <Download className="w-4 h-4 text-emerald-400 shrink-0" />
                        <div>
                          <span className="block font-semibold">Download .ICS File</span>
                          <span className="text-[10px] text-slate-400">Google, Apple & Outlook</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenGoogleCalendarWeb}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 rounded-xl transition-colors text-left"
                      >
                        <ExternalLink className="w-4 h-4 text-cyan-400 shrink-0" />
                        <div>
                          <span className="block font-semibold">Google Calendar Web</span>
                          <span className="text-[10px] text-slate-400">1-Click web creation</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setIsExportMenuOpen(false); handleSyncAllToGCal(); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 rounded-xl transition-colors text-left border-t border-slate-800"
                      >
                        <CalendarPlus className="w-4 h-4 text-indigo-400 shrink-0" />
                        <div>
                          <span className="block font-semibold">Direct OAuth Sync</span>
                          <span className="text-[10px] text-slate-400">Google Account Sync</span>
                        </div>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {safeTasks.length > 0 ? (
                <motion.button
                  id="btn-clear-routine-today"
                  onClick={() => handleOpenClearModal(currentDate, 'day')}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-red-50 dark:bg-slate-800/80 dark:hover:bg-red-950/40 text-slate-700 hover:text-red-600 dark:text-slate-300 dark:hover:text-red-400 border border-slate-300/80 hover:border-red-200 dark:border-slate-700 dark:hover:border-red-900/50 transition-colors shadow-xs"
                  title={`Clear schedule for ${activeDateFormatted} (0 plans)`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Day</span>
                </motion.button>
              ) : (
                <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-slate-100/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700/60 shadow-xs">
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span>0 Plans (Clean Slate)</span>
                </span>
              )}

              {/* Star Focus Rating */}
              <div className="flex items-center gap-1 pl-2 border-l border-slate-200 dark:border-slate-800">
                {[1, 2, 3, 4, 5].map((star) => (
                  <motion.button
                    key={star}
                    id={`btn-star-rating-${star}`}
                    onClick={() => { playHapticClick('thock'); onUpdateRating(star); }}
                    whileHover={{ scale: 1.25 }}
                    whileTap={{ scale: 0.9 }}
                    className="p-0.5 focus:outline-hidden"
                    title={`Rate day focus as ${star} star(s)`}
                  >
                    <Star
                      className={`w-4 h-4 transition-colors ${
                        star <= focusRating
                          ? 'text-orange-400 fill-orange-400 drop-shadow-[0_0_4px_rgba(251,146,60,0.5)]'
                          : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </TiltCard>

      {/* Sync Status Banner */}
      {syncStatus && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl text-cyan-400 text-xs font-semibold flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 animate-spin text-cyan-400" />
            <span>{syncStatus}</span>
          </div>
          <button onClick={() => setSyncStatus(null)} className="text-cyan-400/60 hover:text-cyan-400 text-xs">
            Dismiss
          </button>
        </motion.div>
      )}

      {/* 4. MAIN VIEW CONTAINER: SINGLE DAY VIEW OR 7-DAY WEEK MATRIX */}
      {viewMode === 'day' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-500" />
              <span>Scheduled Time Blocks for {activeDateFormatted}</span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {safeTasks.length} blocks
              </span>
            </h3>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setTargetDateForNewTask(currentDate);
                setIsAddModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-900/30 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Block</span>
            </motion.button>
          </div>

          {safeTasks.length === 0 ? (
            <div className="p-12 text-center border-2 border-dashed border-slate-300 dark:border-slate-800 rounded-3xl bg-slate-50/50 dark:bg-[#0b1329]/40 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mx-auto">
                <CalendarPlus className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
                  {isFutureDate ? `No routine planned yet for ${activeDateFormatted}` : 'No scheduled blocks for this day'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
                  {isFutureDate 
                    ? 'Start organizing your future day now. Clone your current routine or load an optimized productivity protocol.'
                    : 'Start fresh with a blank slate, load a structured routine preset, or copy your routine from another day.'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
                {isFutureDate && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onCopyDaySchedule) {
                        onCopyDaySchedule(todayDateStr, currentDate);
                        triggerConfetti();
                      }
                    }}
                    className="px-4 py-2 text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 text-white rounded-xl shadow-md transition-all flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Clone Today's Routine</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsPresetsMenuOpen(true)}
                  className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md transition-colors"
                >
                  Load Routine Preset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetDateForNewTask(currentDate);
                    setIsAddModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl shadow-md transition-colors"
                >
                  + Add First Block
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {safeTasks.map((task, index) => {
                const catStyle = CATEGORY_COLORS[task.category] || CATEGORY_COLORS.deep_work;
                const durationHours = calculateDurationHours(task.startTime, task.endTime);
                const isActiveCurrentTime = isToday && isTimeInBlock(currentHHMM, task.startTime, task.endTime);
                const timeProgress = isActiveCurrentTime
                  ? getTimeProgressPercent(currentHHMM, task.startTime, task.endTime)
                  : 0;

                return (
                  <motion.div
                    key={task.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`relative p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 overflow-hidden group ${
                      draggedIndex === index ? 'opacity-40 scale-[0.98]' : 'opacity-100'
                    } ${
                      isActiveCurrentTime
                        ? 'bg-emerald-500/10 dark:bg-emerald-950/40 border-emerald-400/80 ring-2 ring-emerald-400/40 shadow-[0_0_25px_rgba(16,185,129,0.25)]'
                        : task.status === 'completed'
                        ? 'bg-slate-50/60 dark:bg-[#0b1329]/40 border-slate-200/80 dark:border-slate-800/80 text-slate-400'
                        : task.status === 'missed'
                        ? 'bg-red-50/40 dark:bg-red-950/20 border-red-200 dark:border-red-900/40'
                        : 'bg-white/90 dark:bg-[#0b1329]/80 backdrop-blur-md border-slate-200/90 dark:border-white/10 hover:border-cyan-400/60 dark:hover:border-cyan-500/50 shadow-xs'
                    }`}
                  >
                    {isActiveCurrentTime && (
                      <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-emerald-400 animate-pulse shadow-[0_0_12px_#10b981]" />
                    )}

                    <div className="flex items-center gap-3.5 w-full sm:w-auto pl-1">
                      <div className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-cyan-500 transition-colors">
                        <GripVertical className="w-4 h-4" />
                      </div>

                      {/* Time pill */}
                      <div 
                        onClick={() => handleOpenEditModal(task, currentDate)}
                        className="cursor-pointer hover:border-cyan-400/60 dark:hover:border-cyan-500/60 flex flex-col items-center justify-center px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 min-w-[110px] border border-slate-200 dark:border-slate-700/60 shadow-xs transition-colors"
                        title="Click to edit timing"
                      >
                        <span>{task.startTime} – {task.endTime}</span>
                        <span className="text-[10px] text-slate-600 dark:text-slate-400 font-normal">
                          ({durationHours}h)
                        </span>
                      </div>

                      {/* Title and details */}
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            onClick={() => handleOpenEditModal(task, currentDate)}
                            className={`text-xs px-2.5 py-0.5 rounded-md font-semibold cursor-pointer ${catStyle.bg} ${catStyle.text} border ${catStyle.border}`}
                            title="Click to edit category"
                          >
                            {task.category.replace('_', ' ')}
                          </span>

                          <h4
                            onClick={() => handleOpenEditModal(task, currentDate)}
                            className={`text-sm font-bold tracking-tight cursor-pointer hover:text-cyan-500 transition-colors ${
                              task.status === 'completed'
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-white'
                            }`}
                            title="Click to edit scheduled block"
                          >
                            {task.title}
                          </h4>

                          {isActiveCurrentTime && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-400/40 flex items-center gap-1 animate-pulse">
                              <Radio className="w-2.5 h-2.5" /> Live Now
                            </span>
                          )}

                          {task.syncedToGCal && (
                            <span
                              title="Synced to Google Calendar"
                              className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60 font-medium"
                            >
                              ✓ GCal
                            </span>
                          )}
                        </div>

                        {task.notes && (
                          <p 
                            onClick={() => handleOpenEditModal(task, currentDate)}
                            className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                            title="Click to edit notes"
                          >
                            {task.notes}
                          </p>
                        )}

                        {isActiveCurrentTime && (
                          <div className="mt-2 flex items-center gap-2 w-full max-w-xs">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full transition-all duration-1000"
                                style={{ width: `${timeProgress}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-mono text-emerald-400 font-bold">
                              {timeProgress}%
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Task Controls */}
                    <div className="flex items-center gap-1.5 mt-3 sm:mt-0 w-full sm:w-auto justify-end">
                      {isToday && onOpenFocusTimer && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => { playHapticClick('thock'); onOpenFocusTimer(task.id); }}
                          className="p-2 rounded-xl text-slate-400 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Start Focus Session for this task"
                        >
                          <Play className="w-4 h-4" />
                        </motion.button>
                      )}

                      <select
                        value={task.status}
                        onChange={(e) => handleStatusChange(task.id, e.target.value as TaskStatus)}
                        className={`text-xs font-semibold px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer focus:outline-hidden ${
                          task.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                            : task.status === 'in_progress'
                            ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 animate-pulse'
                            : task.status === 'missed'
                            ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800'
                            : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                        }`}
                      >
                        <option value="planned">Planned</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="missed">Missed</option>
                      </select>

                      <button
                        onClick={() => handleOpenEditModal(task, currentDate)}
                        className="p-2 rounded-xl text-slate-400 hover:text-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 transition-colors"
                        title="Edit scheduled block details"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleSyncTaskToGCal(task)}
                        className={`p-2 rounded-xl transition-colors ${
                          task.syncedToGCal
                            ? 'text-cyan-500 hover:text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40'
                            : 'text-slate-400 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title={task.syncedToGCal ? 'Re-sync with Calendar' : 'Sync to Calendar'}
                      >
                        <CalendarPlus className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        title="Delete task block"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* 7-DAY WEEK SCHEDULE MATRIX VIEW */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-cyan-500" />
              <span>7-Day Full Week Schedule Matrix</span>
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevWeek}
                className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors flex items-center gap-1"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
                <span>Prev Week</span>
              </button>
              <button
                type="button"
                onClick={handleNextWeek}
                className="px-2.5 py-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors flex items-center gap-1"
              >
                <span>Next Week</span>
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
            {weekDays.map((day) => (
              <div
                key={day.dateStr}
                className={`p-3 rounded-2xl border flex flex-col justify-between space-y-3 ${
                  day.isSelected
                    ? 'bg-slate-900/90 border-cyan-500/50 shadow-md ring-1 ring-cyan-500/30'
                    : 'bg-slate-900/40 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">{day.dayName}</span>
                    <span className="text-sm font-extrabold text-white font-mono">{day.monthName} {day.dayNumber}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {day.tasks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleOpenClearModal(day.dateStr, 'day')}
                        className="p-1 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-colors text-[10px]"
                        title={`Clear routine for ${day.dayName} (0 plans)`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (onDateChange) {
                          playHapticClick('thock');
                          onDateChange(day.dateStr);
                        }
                        setTargetDateForNewTask(day.dateStr);
                        setIsAddModalOpen(true);
                      }}
                      className="p-1 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 transition-colors text-[10px] font-bold"
                      title={`Add block to ${day.dayName}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 min-h-[140px] flex-1">
                  {day.tasks.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-6">
                      <span className="text-[11px] text-slate-500 italic">No blocks</span>
                      {day.isFuture && (
                        <button
                          type="button"
                          onClick={() => {
                            if (onDateChange) onDateChange(day.dateStr);
                            setTargetDateForNewTask(day.dateStr);
                            setIsAddModalOpen(true);
                          }}
                          className="mt-2 text-[10px] font-bold text-cyan-400 hover:underline"
                        >
                          + Plan Day
                        </button>
                      )}
                    </div>
                  ) : (
                    day.tasks.map((t) => {
                      return (
                        <div
                          key={t.id}
                          className={`group/task relative p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                            t.status === 'completed'
                              ? 'bg-slate-950/60 border-slate-800 text-slate-400'
                              : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:border-cyan-500/50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400 mb-0.5">
                            <span>{t.startTime} - {t.endTime}</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEditModal(t, day.dateStr);
                                }}
                                className="opacity-0 group-hover/task:opacity-100 p-0.5 hover:text-white rounded transition-opacity"
                                title="Edit block"
                              >
                                <Pencil className="w-2.5 h-2.5" />
                              </button>
                              <span className={`w-1.5 h-1.5 rounded-full ${t.status === 'completed' ? 'bg-emerald-400' : 'bg-cyan-400'}`} />
                            </div>
                          </div>
                          <p 
                            onClick={() => {
                              handleOpenEditModal(t, day.dateStr);
                            }}
                            className={`font-semibold line-clamp-2 ${t.status === 'completed' ? 'line-through' : ''}`}
                            title="Click to edit block"
                          >
                            {t.title}
                          </p>
                        </div>
                      );
                    })
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (onDateChange) {
                      playHapticClick('thock');
                      onDateChange(day.dateStr);
                    }
                  }}
                  className={`w-full py-1 text-[10px] font-bold rounded-lg text-center transition-colors ${
                    day.isSelected ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {day.isSelected ? 'Active Day' : 'Switch to Day'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. ADD TASK MODAL WITH TARGET DATE SELECTION */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Add Time Block
                </h3>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-semibold p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddTask} className="space-y-4">
                {/* Target Date Selector */}
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                    Scheduled Target Date
                  </label>
                  <input
                    type="date"
                    required
                    value={targetDateForNewTask}
                    onChange={(e) => setTargetDateForNewTask(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                    Block Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Deep Work: System Architecture"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                    Category
                  </label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as TaskCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                  >
                    <option value="deep_work">Deep Work</option>
                    <option value="study">Study</option>
                    <option value="health">Health & Fitness</option>
                    <option value="admin">Admin / Life Ops</option>
                    <option value="leisure">Leisure / Recovery</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      required
                      value={newStartTime}
                      onChange={(e) => setNewStartTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      required
                      value={newEndTime}
                      onChange={(e) => setNewEndTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                    Notes (Optional)
                  </label>
                  <textarea
                    placeholder="Goals, deliverables, or objectives..."
                    value={newTaskNotes}
                    onChange={(e) => setNewTaskNotes(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-600 text-white rounded-xl shadow-md shadow-cyan-500/20"
                  >
                    Save Time Block
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* EDIT SCHEDULED TASK MODAL */}
        {editingTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center border border-cyan-500/30 shadow-xs">
                    <Pencil className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      Edit Scheduled Block
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Update timing, category, notes, or relocate to another day
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseEditModal}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm font-semibold p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveEditedTask} className="space-y-4">
                {/* Target Scheduled Date */}
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                    Scheduled Date
                  </label>
                  <input
                    type="date"
                    required
                    value={editTargetDate}
                    onChange={(e) => setEditTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500 font-mono"
                  />
                  {editTargetDate !== editingOriginDate && (
                    <p className="text-[10px] text-amber-500 dark:text-amber-400 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Will be moved from {formatYMDToDisplay(editingOriginDate)} to {formatYMDToDisplay(editTargetDate)}
                    </p>
                  )}
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                    Block Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. C++ programming"
                    value={editTaskTitle}
                    onChange={(e) => setEditTaskTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                    autoFocus
                  />
                </div>

                {/* Category & Status in 2 columns */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                      Category
                    </label>
                    <select
                      value={editTaskCategory}
                      onChange={(e) => setEditTaskCategory(e.target.value as TaskCategory)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500 font-medium"
                    >
                      <option value="deep_work">Deep Work</option>
                      <option value="study">Study</option>
                      <option value="health">Health & Fitness</option>
                      <option value="admin">Admin / Life Ops</option>
                      <option value="leisure">Leisure / Recovery</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                      Status
                    </label>
                    <select
                      value={editTaskStatus}
                      onChange={(e) => setEditTaskStatus(e.target.value as TaskStatus)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500 font-medium"
                    >
                      <option value="planned">Planned</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="missed">Missed</option>
                    </select>
                  </div>
                </div>

                {/* Time Range with Live Calculated Duration */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                      Time Slot
                    </label>
                    <span className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-md border border-cyan-500/20">
                      Duration: {calculateDurationHours(editStartTime, editEndTime)}h
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Start Time
                      </label>
                      <input
                        type="time"
                        required
                        value={editStartTime}
                        onChange={(e) => setEditStartTime(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        End Time
                      </label>
                      <input
                        type="time"
                        required
                        value={editEndTime}
                        onChange={(e) => setEditEndTime(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Notes / Description */}
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                    Notes & Deliverables (Optional)
                  </label>
                  <textarea
                    placeholder="e.g. Understanding the programming fundamentals of C++..."
                    value={editTaskNotes}
                    onChange={(e) => setEditTaskNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                  />
                </div>

                {/* Modal Footer Controls */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleDeleteFromEditModal}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Block</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCloseEditModal}
                      className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl transition-colors"
                    >
                      Cancel
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      type="submit"
                      className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-600 text-white rounded-xl shadow-md shadow-cyan-500/20"
                    >
                      <Check className="w-4 h-4" />
                      <span>Save Changes</span>
                    </motion.button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* 6. COPY DAY SCHEDULE MODAL */}
        {isCopyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Copy className="w-4 h-4 text-cyan-500" />
                  Copy Routine Schedule
                </h4>
                <button
                  onClick={() => setIsCopyModalOpen(false)}
                  className="text-slate-400 hover:text-slate-200 text-sm"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400">
                Copy all {safeTasks.length} time blocks from <strong className="text-cyan-400 font-semibold">{activeDateFormatted}</strong> to upcoming dates:
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                    Select Target Strategy
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setCopyToMultipleDays('single')}
                      className={`p-2 rounded-xl text-xs font-semibold border transition-all ${
                        copyToMultipleDays === 'single'
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-xs'
                          : 'bg-slate-800/80 border-slate-700 text-slate-400'
                      }`}
                    >
                      Single Date
                    </button>
                    <button
                      type="button"
                      onClick={() => setCopyToMultipleDays('workdays')}
                      className={`p-2 rounded-xl text-xs font-semibold border transition-all ${
                        copyToMultipleDays === 'workdays'
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-xs'
                          : 'bg-slate-800/80 border-slate-700 text-slate-400'
                      }`}
                    >
                      Next 5 Workdays
                    </button>
                    <button
                      type="button"
                      onClick={() => setCopyToMultipleDays('weekend')}
                      className={`p-2 rounded-xl text-xs font-semibold border transition-all ${
                        copyToMultipleDays === 'weekend'
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-xs'
                          : 'bg-slate-800/80 border-slate-700 text-slate-400'
                      }`}
                    >
                      Next Weekend
                    </button>
                  </div>
                </div>

                {copyToMultipleDays === 'single' && (
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400 mb-1">
                      Destination Target Date
                    </label>
                    <input
                      type="date"
                      value={copyTargetDate}
                      onChange={(e) => setCopyTargetDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCopyModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCopySchedule}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-900/40"
                >
                  {copyToMultipleDays === 'single' ? 'Copy Routine' : 'Copy to Selected Days'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* 7. CLEAR DAY ROUTINE CONFIRMATION MODAL */}
        {isClearModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl"
            >
              <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-red-500" />
                {clearScope === 'all'
                  ? 'Clear All Day-Wise Routines (0 Plans)?'
                  : `Clear Routine for ${formatYMDToDisplay(clearTargetDate || currentDate)}?`}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {clearScope === 'all'
                  ? 'This will wipe all scheduled time blocks across all dates, resetting every day to 0 plans.'
                  : `This will remove all scheduled time blocks for ${clearTargetDate || currentDate}, leaving exactly 0 plans.`}
                {' '}<strong className="text-emerald-600 dark:text-emerald-400 font-semibold">Habits, 365-day heatmaps, and warrior XP will remain 100% safe.</strong>
              </p>

              {/* Scope Switcher */}
              <div className="pt-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Clear Scope
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setClearScope('day')}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all text-center ${
                      clearScope === 'day'
                        ? 'bg-red-500/15 border-red-500/50 text-red-600 dark:text-red-400 ring-1 ring-red-500/30'
                        : 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    This Day Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setClearScope('all')}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-all text-center ${
                      clearScope === 'all'
                        ? 'bg-red-500/15 border-red-500/50 text-red-600 dark:text-red-400 ring-1 ring-red-500/30'
                        : 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    All Days (0 Plans)
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setIsClearModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClearRoutine}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 shadow-sm transition-colors"
                >
                  {clearScope === 'all' ? 'Clear All Days' : 'Clear Day Schedule'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
