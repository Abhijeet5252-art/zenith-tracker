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
  Pencil,
  Lock,
  Anchor
} from 'lucide-react';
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
    id: 'golden-5-to-9',
    name: '5-to-9 AM Golden Routine',
    description: '4h leverage morning block: Theory, Sunlight Walk, Deep Build & Fuel',
    icon: '⚡',
    tasks: [
      { title: 'Theory & High-Leverage Acquisition', startTime: '05:00', endTime: '06:30', category: 'study', status: 'planned', isAnchorBlock: true, notes: 'Focused learning before distractions begin' },
      { title: 'Zone 2 Sunlight Walk & Hydration', startTime: '06:30', endTime: '07:00', category: 'health', status: 'planned', isAnchorBlock: true, notes: 'Morning light exposure and movement' },
      { title: 'Hands-On Core Architecture Build', startTime: '07:00', endTime: '08:30', category: 'deep_work', status: 'planned', isAnchorBlock: true, notes: 'Unbroken shipping session' },
      { title: 'High-Protein Breakfast & Reset', startTime: '08:30', endTime: '09:00', category: 'health', status: 'planned', isAnchorBlock: true, notes: 'Transition to main workday' },
    ]
  },
  {
    id: 'deep-work-blitz',
    name: 'Deep Work Blitz (2 × 90m)',
    description: 'Two unbroken 90-minute focus sprints separated by active recovery',
    icon: '🎯',
    tasks: [
      { title: 'Sprint 1: Unbroken Deep Focus', startTime: '09:30', endTime: '11:00', category: 'deep_work', status: 'planned', isAnchorBlock: true, notes: 'Zero notifications, single problem focus' },
      { title: 'Active Deload & Eye Rest', startTime: '11:00', endTime: '11:20', category: 'health', status: 'planned', notes: 'Step away from screens and hydrate' },
      { title: 'Sprint 2: Architecture & Deployment', startTime: '11:20', endTime: '12:50', category: 'deep_work', status: 'planned', isAnchorBlock: true, notes: 'Complete deliverable and verify' },
    ]
  },
  {
    id: 'deep-work',
    name: 'Full-Day Deep Work Protocol',
    description: 'High cognitive output morning blocks + strategic afternoon wrap-up',
    icon: '🔥',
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
    name: 'Weekend Recharge',
    description: 'Active recovery, outdoor movement, weekly audit, and creative sandbox',
    icon: '🌿',
    tasks: [
      { title: 'Morning Outdoor Cardio & Sunlight', startTime: '07:30', endTime: '09:00', category: 'health', status: 'planned', notes: 'Zone 2 run or walk' },
      { title: 'Weekly Roadmap & Skill Matrix Audit', startTime: '10:00', endTime: '11:30', category: 'study', status: 'planned', isAnchorBlock: true, notes: 'Review progress and align priorities' },
      { title: 'Healthy Lunch & Recovery', startTime: '12:00', endTime: '13:30', category: 'health', status: 'planned', notes: 'Relax and recharge' },
      { title: 'Open Sandbox & Creative Experimentation', startTime: '14:00', endTime: '16:30', category: 'deep_work', status: 'planned', notes: 'Side project or creative pursuit' },
    ]
  },
  {
    id: 'exam-crunch',
    name: 'Hyper-Focus Study / Crunch Block',
    description: 'Spaced repetition, mock testing, and active recall blocks',
    icon: '📚',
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
  const [newIsAnchorBlock, setNewIsAnchorBlock] = useState(false);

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
  const [editIsAnchorBlock, setEditIsAnchorBlock] = useState(false);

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

  const handleStatusChange = (taskId: string, newStatus: TaskStatus) => {
    playHapticClick(newStatus === 'completed' ? 'thock' : 'crisp');
    const updated = safeTasks.map((t) => {
      if (t.id === taskId) {
        return { ...t, status: newStatus };
      }
      return t;
    });
    onUpdateTasks(updated);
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
    setEditIsAnchorBlock(!!task.isAnchorBlock);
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
      isAnchorBlock: editIsAnchorBlock,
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
      isAnchorBlock: newIsAnchorBlock,
    };

    if (targetDateForNewTask === currentDate) {
      onUpdateTasks([...safeTasks, newTask]);
    } else if (onUpdateTasksForDate) {
      const existing = allTasks[targetDateForNewTask] || [];
      onUpdateTasksForDate(targetDateForNewTask, [...existing, newTask]);
    }

    setNewTaskTitle('');
    setNewTaskNotes('');
    setNewIsAnchorBlock(false);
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
    <div className="space-y-8">
      {/* 1. DAY-WISE SCHEDULING INTERACTIVE RIBBON */}
      <TiltCard tiltIntensity={3} highContrast={highContrast}>
        <div className="p-5 sm:p-6 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl text-[var(--text-primary)] space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20 flex items-center justify-center">
                <CalendarDays className="w-4.5 h-4.5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-base font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                    <span>Day-Wise Schedule Navigator</span>
                  </h3>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-lg font-mono tabular-nums bg-[var(--bg-inset)] text-[var(--text-secondary)] border border-[var(--border-hairline)] font-medium">
                    {activeDateFormatted}
                  </span>
                  {isFutureDate && (
                    <span className="text-[11px] px-2 py-0.5 rounded-lg bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/25 font-medium flex items-center gap-1 tabular-nums">
                      <CalendarClock className="w-3 h-3" />
                      +{daysDifferenceFromToday} {daysDifferenceFromToday === 1 ? 'day' : 'days'} ahead
                    </span>
                  )}
                  {isToday && (
                    <span className="text-[11px] px-2 py-0.5 rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/25 font-medium">
                      Today
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Browse past, present, or plan upcoming routine blocks
                </p>
              </div>
            </div>

            {/* Quick Navigation Controls & Mode Switcher */}
            <div className="flex items-center gap-2 flex-wrap lg:flex-nowrap">
              <div className="flex items-center gap-1 bg-[var(--bg-inset)] p-1 rounded-xl border border-[var(--border-hairline)] text-xs">
                <button
                  type="button"
                  onClick={handleJumpToToday}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    isToday
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-hairline)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  title="Jump to Today"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={handleJumpToTomorrow}
                  className="px-2.5 py-1 rounded-lg font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
                  title="Jump to Tomorrow"
                >
                  Tomorrow
                </button>
                <button
                  type="button"
                  onClick={handleJumpToNextMonday}
                  className="px-2.5 py-1 rounded-lg font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors hidden sm:inline-block"
                  title="Jump to Next Monday"
                >
                  Next Mon
                </button>
              </div>

              <div className="flex items-center bg-[var(--bg-inset)] rounded-xl p-0.5 border border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={handlePrevWeek}
                  className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] rounded-lg transition-colors"
                  title="Previous Week (-7 days)"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handlePrevDay}
                  className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] rounded-lg transition-colors"
                  title="Previous Day (-1 day)"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextDay}
                  className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] rounded-lg transition-colors"
                  title="Next Day (+1 day)"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleNextWeek}
                  className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] rounded-lg transition-colors"
                  title="Next Week (+7 days)"
                >
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>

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
                  className="bg-[var(--bg-inset)] hover:border-[var(--border-strong)] text-xs font-medium tabular-nums text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-[var(--accent-primary)] transition-colors cursor-pointer"
                  title="Jump to any specific date in the future or past"
                />
              </div>

              <div className="flex items-center bg-[var(--bg-inset)] p-0.5 rounded-xl border border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => { playHapticClick('crisp'); setViewMode('day'); }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    viewMode === 'day'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-hairline)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  title="Single Day Deep Focus View"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Day View</span>
                </button>
                <button
                  type="button"
                  onClick={() => { playHapticClick('crisp'); setViewMode('week'); }}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    viewMode === 'week'
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] border border-[var(--border-hairline)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  title="7-Day Multi-Day Week Schedule Matrix"
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Week Matrix</span>
                </button>
              </div>
            </div>
          </div>

          {/* 7-DAY INTERACTIVE SCHEDULE STRIP */}
          <div className="grid grid-cols-7 gap-2.5 overflow-x-auto no-scrollbar pt-1">
            {weekDays.map((day) => (
              <motion.button
                key={day.dateStr}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.18 }}
                onClick={() => {
                  if (onDateChange) {
                    playHapticClick('thock');
                    onDateChange(day.dateStr);
                  }
                }}
                className={`p-3 rounded-xl text-center border transition-colors flex flex-col items-center justify-between min-w-[75px] relative ${
                  day.isSelected
                    ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/45 text-[var(--text-primary)]'
                    : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)]'
                }`}
              >
                {day.isToday && (
                  <span className="absolute -top-1.5 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] tracking-wider">
                    TODAY
                  </span>
                )}

                <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block">
                  {day.dayName}
                </span>

                <span className={`text-base font-semibold font-mono tabular-nums my-0.5 block ${day.isSelected ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]'}`}>
                  {day.dayNumber}
                </span>

                <div className="mt-1 flex items-center justify-center">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium tabular-nums ${
                    day.taskCount > 0
                      ? day.completedCount === day.taskCount
                        ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
                      : day.isFuture
                      ? 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                      : 'text-[var(--text-muted)]'
                  }`}>
                    {day.taskCount > 0 ? `${day.completedCount}/${day.taskCount}` : day.isFuture ? 'Plan' : '0 blocks'}
                  </span>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </TiltCard>

      {/* FUTURE DATE PLANNING BANNER */}
      {isFutureDate && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--accent-amber)]/30 text-[var(--text-primary)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/25 text-[var(--accent-amber)] flex items-center justify-center">
              <CalendarClock className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-amber)]">
                  Future Planning Mode
                </span>
                <span className="text-[11px] font-mono tabular-nums font-medium px-2 py-0.5 rounded-md bg-[var(--bg-inset)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
                  +{daysDifferenceFromToday} days
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Organize time blocks ahead of time for <strong className="text-[var(--text-primary)] font-semibold">{activeDateFormatted}</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <button
              type="button"
              onClick={() => {
                if (onCopyDaySchedule) {
                  playHapticClick('thock');
                  onCopyDaySchedule(todayDateStr, currentDate);
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] rounded-xl transition-colors"
              title="Copy today's current routine into this future date"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Clone Today's Routine</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPresetsMenuOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[var(--bg-inset)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] border border-[var(--border-hairline)] rounded-xl transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>Apply Preset</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* 2. REAL-TIME LIVE TRACKER & TIME ENGINE BANNER */}
      {isToday && (
        <TiltCard tiltIntensity={3} highContrast={highContrast}>
          <div className="p-5 sm:p-6 bg-[var(--bg-surface)] text-[var(--text-primary)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20 flex items-center justify-center">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                    Live Time Tracker
                  </span>
                  <span className="font-mono tabular-nums text-xs font-medium px-2 py-0.5 rounded-lg bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                    {currentTimeString12h}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {activeTask ? (
                    <span>
                      Active Now: <strong className="text-[var(--text-primary)] font-semibold">{activeTask.title}</strong> <span className="tabular-nums text-[var(--text-muted)]">({formatTime12h(activeTask.startTime)} – {formatTime12h(activeTask.endTime)})</span>
                    </span>
                  ) : upcomingTask ? (
                    <span>
                      Next Up: <strong className="text-[var(--text-primary)] font-semibold">{upcomingTask.title}</strong> <span className="tabular-nums text-[var(--text-muted)]">in {getMinutesUntil(currentHHMM, upcomingTask.startTime)} mins</span>
                    </span>
                  ) : (
                    'All scheduled blocks for the day have finished.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end flex-wrap">
              {onToggleAutoSchedule && (
                <button
                  onClick={() => { playHapticClick('crisp'); onToggleAutoSchedule(!autoScheduleEnabled); }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors border ${
                    autoScheduleEnabled
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/30 text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                  }`}
                  title="Automatically transition task status based on current time"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Auto-Progress: {autoScheduleEnabled ? 'ON' : 'OFF'}</span>
                </button>
              )}

              {onOpenFocusTimer && (
                <button
                  onClick={() => { playHapticClick('thock'); onOpenFocusTimer(activeTask?.id); }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] transition-colors"
                >
                  <Brain className="w-4 h-4" />
                  <span>Focus Timer</span>
                </button>
              )}
            </div>
          </div>
        </TiltCard>
      )}

      {/* 3. EXECUTION SCORE & SCHEDULING ACTION TOOLBAR */}
      <TiltCard tiltIntensity={3} highContrast={highContrast} interactive={false}>
        <div className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="relative flex items-center justify-center">
                <svg width="96" height="96" className="transform -rotate-90">
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    stroke="var(--bg-inset)"
                    strokeWidth="7"
                    className="fill-none"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    stroke="var(--accent-primary)"
                    strokeWidth="7"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    className="transition-all duration-700 ease-out fill-none"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center">
                  <span className="font-semibold text-lg font-mono tabular-nums text-[var(--text-primary)]">
                    <AnimatedCounter value={executionScore} suffix="%" />
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-xl font-semibold text-[var(--text-primary)] tracking-tight">
                    {isFutureDate ? 'Planned Execution Outline' : 'Daily Execution Score'}
                  </h2>
                  {executionScore === 100 && totalTasks > 0 && (
                    <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-medium bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/25 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Complete
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1 tabular-nums">
                  {isFutureDate
                    ? `${totalTasks} blocks scheduled in advance • ${activeDateFormatted}`
                    : `${completedTasks} of ${totalTasks} blocks executed • ${activeDateFormatted}`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-start md:justify-end">
              <div className="relative">
                <button
                  onClick={() => { playHapticClick('crisp'); setIsPresetsMenuOpen(!isPresetsMenuOpen); }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[var(--bg-inset)] hover:border-[var(--border-strong)] text-[var(--text-primary)] border border-[var(--border-hairline)] transition-colors"
                  title="Apply standard routine templates and protocols"
                >
                  <Sliders className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Presets</span>
                  <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
                </button>

                <AnimatePresence>
                  {isPresetsMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: 4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: 4 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 w-72 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl shadow-xl z-30 p-2 space-y-1 text-left"
                    >
                      <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-hairline)]">
                        Choose Schedule Template
                      </div>
                      {ROUTINE_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyPreset(preset)}
                          className="w-full flex items-start gap-2.5 p-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-inset)] rounded-xl transition-colors text-left"
                        >
                          <span className="text-base shrink-0 mt-0.5">{preset.icon}</span>
                          <div>
                            <span className="font-semibold text-[var(--text-primary)] block">{preset.name}</span>
                            <span className="text-[11px] text-[var(--text-muted)] leading-tight block mt-0.5">{preset.description}</span>
                          </div>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={() => { playHapticClick('crisp'); setIsCopyModalOpen(true); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[var(--bg-inset)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)] transition-colors"
                title="Copy schedule to tomorrow or future dates"
              >
                <Copy className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>Copy...</span>
              </button>

              <div className="relative">
                <button
                  id="btn-export-calendar-menu"
                  onClick={() => { playHapticClick('crisp'); setIsExportMenuOpen(!isExportMenuOpen); }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[var(--bg-inset)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)] transition-colors"
                  title="Export or Sync schedule with calendar"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span>Export</span>
                  <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
                </button>

                <AnimatePresence>
                  {isExportMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: 4 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: 4 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 w-56 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl shadow-xl z-30 p-1.5 space-y-1"
                    >
                      <button
                        type="button"
                        onClick={handleDownloadICS}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-inset)] rounded-xl transition-colors text-left"
                      >
                        <Download className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                        <div>
                          <span className="block font-semibold">Download .ICS File</span>
                          <span className="text-[10px] text-[var(--text-muted)]">Google, Apple & Outlook</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenGoogleCalendarWeb}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-inset)] rounded-xl transition-colors text-left"
                      >
                        <ExternalLink className="w-4 h-4 text-[var(--accent-amber)] shrink-0" />
                        <div>
                          <span className="block font-semibold">Google Calendar Web</span>
                          <span className="text-[10px] text-[var(--text-muted)]">1-Click web creation</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => { setIsExportMenuOpen(false); handleSyncAllToGCal(); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-inset)] rounded-xl transition-colors text-left border-t border-[var(--border-hairline)]"
                      >
                        <CalendarPlus className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                        <div>
                          <span className="block font-semibold">Direct OAuth Sync</span>
                          <span className="text-[10px] text-[var(--text-muted)]">Google Account Sync</span>
                        </div>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {safeTasks.length > 0 ? (
                <button
                  id="btn-clear-routine-today"
                  onClick={() => handleOpenClearModal(currentDate, 'day')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[var(--bg-inset)] hover:border-rose-500/40 text-[var(--text-secondary)] hover:text-rose-400 border border-[var(--border-hairline)] transition-colors"
                  title={`Clear schedule for ${activeDateFormatted} (0 plans)`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Day</span>
                </button>
              ) : (
                <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium bg-[var(--bg-inset)] text-[var(--text-muted)] border border-[var(--border-hairline)]">
                  <Check className="w-3 h-3 text-[var(--accent-primary)]" />
                  <span>Clean Slate</span>
                </span>
              )}

              <div className="flex items-center gap-1 pl-2 border-l border-[var(--border-hairline)]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    id={`btn-star-rating-${star}`}
                    onClick={() => { playHapticClick('thock'); onUpdateRating(star); }}
                    className="p-0.5 focus:outline-hidden transition-transform hover:scale-110"
                    title={`Rate day focus as ${star} star(s)`}
                  >
                    <Star
                      className={`w-4 h-4 transition-colors ${
                        star <= focusRating
                          ? 'text-[var(--accent-amber)] fill-[var(--accent-amber)]'
                          : 'text-[var(--border-strong)]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </TiltCard>

      {/* Sync Status Banner */}
      {syncStatus && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className="p-3.5 bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 rounded-2xl text-[var(--accent-primary)] text-xs font-medium flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 animate-spin" />
            <span>{syncStatus}</span>
          </div>
          <button onClick={() => setSyncStatus(null)} className="opacity-70 hover:opacity-100 text-xs">
            Dismiss
          </button>
        </motion.div>
      )}

      {/* 4. MAIN VIEW CONTAINER: SINGLE DAY VIEW OR 7-DAY WEEK MATRIX */}
      {viewMode === 'day' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-display font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Scheduled Time Blocks for {activeDateFormatted}</span>
              <span className="text-xs font-mono tabular-nums px-2.5 py-0.5 rounded-full bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                {safeTasks.length} blocks
              </span>
            </h3>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setTargetDateForNewTask(currentDate);
                setIsAddModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] shadow-xs transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add Block</span>
            </motion.button>
          </div>

          {safeTasks.length === 0 ? (
            <div className="p-12 text-center border-2 border-dashed border-[var(--border-strong)] rounded-3xl bg-[var(--bg-inset)]/40 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center mx-auto">
                <CalendarPlus className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-base font-display font-semibold text-[var(--text-primary)]">
                  {isFutureDate ? `No routine planned yet for ${activeDateFormatted}` : 'No scheduled blocks for this day'}
                </h4>
                <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto mt-1">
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
                        playHapticClick('thock');
                        onCopyDaySchedule(todayDateStr, currentDate);
                      }
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-[var(--bg-surface)] hover:bg-[var(--bg-inset)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-xl transition-colors flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span>Clone Today's Routine</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsPresetsMenuOpen(true)}
                  className="px-4 py-2 text-xs font-semibold bg-[var(--bg-surface)] hover:bg-[var(--bg-inset)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-xl transition-colors"
                >
                  Load Routine Preset
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTargetDateForNewTask(currentDate);
                    setIsAddModalOpen(true);
                  }}
                  className="px-4 py-2 text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] rounded-xl transition-colors"
                >
                  + Add First Block
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 touch-pan-y day-planner-scroll">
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
                    layout="position"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`animated-list-item hardware-accelerated relative p-4 rounded-2xl border transition-colors duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 overflow-hidden group ${
                      draggedIndex === index ? 'opacity-40 scale-[0.98]' : 'opacity-100'
                    } ${
                      isActiveCurrentTime
                        ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/40'
                        : task.status === 'completed'
                        ? 'bg-[var(--bg-inset)]/50 border-[var(--border-hairline)] text-[var(--text-muted)]'
                        : task.status === 'missed'
                        ? 'bg-rose-500/[0.06] border-rose-500/25'
                        : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 w-full sm:w-auto">
                      <div className="cursor-grab active:cursor-grabbing text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors">
                        <GripVertical className="w-4 h-4" />
                      </div>

                      {/* Time pill */}
                      <div 
                        onClick={() => handleOpenEditModal(task, currentDate)}
                        className="cursor-pointer hover:border-[var(--accent-primary)]/60 flex flex-col items-center justify-center px-3 py-1.5 rounded-xl bg-[var(--bg-inset)] font-mono tabular-nums text-xs font-semibold text-[var(--text-secondary)] min-w-[110px] border border-[var(--border-hairline)] transition-colors"
                        title="Click to edit timing"
                      >
                        <span>{task.startTime} – {task.endTime}</span>
                        <span className="text-[10px] text-[var(--text-muted)] font-normal">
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
                            className={`text-sm font-semibold tracking-tight cursor-pointer hover:text-[var(--accent-primary)] transition-colors ${
                              task.status === 'completed'
                                ? 'line-through text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                            title="Click to edit scheduled block"
                          >
                            {task.title}
                          </h4>

                          {task.isAnchorBlock && (
                            <span
                              title="Locked Recurring Anchor Block — Non-negotiable discipline slot"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/30 text-[10px] font-bold"
                            >
                              <Lock className="w-2.5 h-2.5" />
                              <span>Anchor Block</span>
                            </span>
                          )}

                          {isActiveCurrentTime && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/30 flex items-center gap-1">
                              <Radio className="w-2.5 h-2.5" /> Active
                            </span>
                          )}

                          {task.syncedToGCal && (
                            <span
                              title="Synced to Google Calendar"
                              className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/25 font-medium"
                            >
                              ✓ GCal
                            </span>
                          )}
                        </div>

                        {task.notes && (
                          <p 
                            onClick={() => handleOpenEditModal(task, currentDate)}
                            className="text-xs text-[var(--text-muted)] mt-1 max-w-md cursor-pointer hover:text-[var(--text-secondary)] transition-colors"
                            title="Click to edit notes"
                          >
                            {task.notes}
                          </p>
                        )}

                        {isActiveCurrentTime && (
                          <div className="mt-2 flex items-center gap-2 w-full max-w-xs">
                            <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-inset)] overflow-hidden">
                              <div
                                className="h-full bg-[var(--accent-primary)] rounded-full transition-all duration-1000"
                                style={{ width: `${timeProgress}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-mono tabular-nums text-[var(--accent-primary)] font-bold">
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
                          className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-inset)] transition-colors"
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
                            ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/30'
                            : task.status === 'in_progress'
                            ? 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] border-[var(--accent-amber)]/30'
                            : task.status === 'missed'
                            ? 'bg-rose-500/10 text-rose-500 border-rose-500/25'
                            : 'bg-[var(--bg-inset)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                        }`}
                      >
                        <option value="planned">Planned</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="missed">Missed</option>
                      </select>

                      <button
                        onClick={() => handleOpenEditModal(task, currentDate)}
                        className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] transition-colors"
                        title="Edit scheduled block details"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleSyncTaskToGCal(task)}
                        className={`p-2 rounded-xl transition-colors ${
                          task.syncedToGCal
                            ? 'text-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-inset)]'
                        }`}
                        title={task.syncedToGCal ? 'Re-sync with Calendar' : 'Sync to Calendar'}
                      >
                        <CalendarPlus className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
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
            <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>7-Day Full Week Schedule Matrix</span>
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevWeek}
                className="px-2.5 py-1 text-xs font-semibold bg-[var(--bg-inset)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-hairline)] rounded-lg transition-colors flex items-center gap-1"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
                <span>Prev Week</span>
              </button>
              <button
                type="button"
                onClick={handleNextWeek}
                className="px-2.5 py-1 text-xs font-semibold bg-[var(--bg-inset)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-hairline)] rounded-lg transition-colors flex items-center gap-1"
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
                className={`p-3 rounded-2xl border flex flex-col justify-between space-y-3 transition-colors ${
                  day.isSelected
                    ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)]/50 shadow-sm ring-1 ring-[var(--accent-primary)]/20'
                    : 'bg-[var(--bg-surface)]/70 border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                  <div>
                    <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase block">{day.dayName}</span>
                    <span className="text-sm font-extrabold text-[var(--text-primary)] font-mono tabular-nums">{day.monthName} {day.dayNumber}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {day.tasks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleOpenClearModal(day.dateStr, 'day')}
                        className="p-1 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors text-[10px]"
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
                      className="p-1 rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] hover:opacity-85 transition-opacity text-[10px] font-bold"
                      title={`Add block to ${day.dayName}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 min-h-[140px] flex-1">
                  {day.tasks.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center py-6">
                      <span className="text-[11px] text-[var(--text-muted)] italic">No blocks</span>
                      {day.isFuture && (
                        <button
                          type="button"
                          onClick={() => {
                            if (onDateChange) onDateChange(day.dateStr);
                            setTargetDateForNewTask(day.dateStr);
                            setIsAddModalOpen(true);
                          }}
                          className="mt-2 text-[10px] font-bold text-[var(--accent-primary)] hover:underline"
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
                          className={`group/task relative p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                            t.status === 'completed'
                              ? 'bg-[var(--bg-inset)]/60 border-[var(--border-hairline)] text-[var(--text-muted)]'
                              : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[var(--accent-primary)] mb-0.5">
                            <span className="flex items-center gap-1">
                              {t.isAnchorBlock && (
                                <span title="Locked Anchor Block" className="inline-flex items-center">
                                  <Lock className="w-2.5 h-2.5 text-[var(--accent-amber)]" />
                                </span>
                              )}
                              <span>{t.startTime} - {t.endTime}</span>
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEditModal(t, day.dateStr);
                                }}
                                className="opacity-0 group-hover/task:opacity-100 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded transition-opacity"
                                title="Edit block"
                              >
                                <Pencil className="w-2.5 h-2.5" />
                              </button>
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  t.status === 'completed'
                                    ? 'bg-[var(--accent-primary)]'
                                    : t.isAnchorBlock
                                      ? 'bg-[var(--accent-amber)]'
                                      : 'bg-[var(--text-muted)]'
                                }`}
                              />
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
                    day.isSelected
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                      : 'bg-[var(--bg-inset)] text-[var(--text-secondary)] border border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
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
          <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="modal-content bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <h3 className="text-lg font-display font-semibold text-[var(--text-primary)]">
                  Add Time Block
                </h3>
                <button
                  onClick={() => setIsAddModalOpen(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-sm font-semibold p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAddTask} className="space-y-4">
                {/* Target Date Selector */}
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Scheduled Target Date
                  </label>
                  <input
                    type="date"
                    required
                    value={targetDateForNewTask}
                    onChange={(e) => setTargetDateForNewTask(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Block Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Deep Work: System Architecture"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Category
                  </label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as TaskCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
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
                    <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      required
                      value={newStartTime}
                      onChange={(e) => setNewStartTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      required
                      value={newEndTime}
                      onChange={(e) => setNewEndTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Notes (Optional)
                  </label>
                  <textarea
                    placeholder="Goals, deliverables, or objectives..."
                    value={newTaskNotes}
                    onChange={(e) => setNewTaskNotes(e.target.value)}
                    rows={2}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                  />
                </div>

                {/* Recurring Anchor Block Toggle */}
                <div className="p-3.5 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] flex items-center justify-center shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-[var(--text-primary)] block">
                        Recurring Anchor Block
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] block leading-tight">
                        Locks as a non-negotiable discipline slot with high-contrast anchor badge
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={newIsAnchorBlock}
                    onChange={(e) => setNewIsAnchorBlock(e.target.checked)}
                    className="w-4 h-4 accent-[var(--accent-amber)] rounded cursor-pointer shrink-0"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] rounded-xl transition-colors"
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
          <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="modal-content bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center border border-[var(--accent-primary)]/25">
                    <Pencil className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-display font-semibold text-[var(--text-primary)]">
                      Edit Scheduled Block
                    </h3>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Update timing, category, notes, or relocate to another day
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseEditModal}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-sm font-semibold p-1"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveEditedTask} className="space-y-4">
                {/* Target Scheduled Date */}
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Scheduled Date
                  </label>
                  <input
                    type="date"
                    required
                    value={editTargetDate}
                    onChange={(e) => setEditTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40 font-mono"
                  />
                  {editTargetDate !== editingOriginDate && (
                    <p className="text-[10px] text-[var(--accent-amber)] mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Will be moved from {formatYMDToDisplay(editingOriginDate)} to {formatYMDToDisplay(editTargetDate)}
                    </p>
                  )}
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Block Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. C++ programming"
                    value={editTaskTitle}
                    onChange={(e) => setEditTaskTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm font-semibold focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                    autoFocus
                  />
                </div>

                {/* Category & Status in 2 columns */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                      Category
                    </label>
                    <select
                      value={editTaskCategory}
                      onChange={(e) => setEditTaskCategory(e.target.value as TaskCategory)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40 font-medium"
                    >
                      <option value="deep_work">Deep Work</option>
                      <option value="study">Study</option>
                      <option value="health">Health & Fitness</option>
                      <option value="admin">Admin / Life Ops</option>
                      <option value="leisure">Leisure / Recovery</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                      Status
                    </label>
                    <select
                      value={editTaskStatus}
                      onChange={(e) => setEditTaskStatus(e.target.value as TaskStatus)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40 font-medium"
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
                    <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)]">
                      Time Slot
                    </label>
                    <span className="text-xs font-mono tabular-nums font-bold text-[var(--accent-primary)] bg-[var(--accent-primary-soft)] px-2 py-0.5 rounded-md border border-[var(--accent-primary)]/20">
                      Duration: {calculateDurationHours(editStartTime, editEndTime)}h
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] mb-0.5">
                        Start Time
                      </label>
                      <input
                        type="time"
                        required
                        value={editStartTime}
                        onChange={(e) => setEditStartTime(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[var(--text-muted)] mb-0.5">
                        End Time
                      </label>
                      <input
                        type="time"
                        required
                        value={editEndTime}
                        onChange={(e) => setEditEndTime(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                      />
                    </div>
                  </div>
                </div>

                {/* Notes / Description */}
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                    Notes & Deliverables (Optional)
                  </label>
                  <textarea
                    placeholder="e.g. Understanding the programming fundamentals of C++..."
                    value={editTaskNotes}
                    onChange={(e) => setEditTaskNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-sm focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                  />
                </div>

                {/* Recurring Anchor Block Toggle */}
                <div className="p-3.5 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/30 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] flex items-center justify-center shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-[var(--text-primary)] block">
                        Recurring Anchor Block
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] block leading-tight">
                        Locks as a non-negotiable discipline slot with high-contrast anchor badge
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={editIsAnchorBlock}
                    onChange={(e) => setEditIsAnchorBlock(e.target.checked)}
                    className="w-4 h-4 accent-[var(--accent-amber)] rounded cursor-pointer shrink-0"
                  />
                </div>

                {/* Modal Footer Controls */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={handleDeleteFromEditModal}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10 rounded-xl transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Block</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCloseEditModal}
                      className="px-4 py-2 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl transition-colors"
                    >
                      Cancel
                    </button>
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] rounded-xl transition-colors"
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
          <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="modal-content bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <h4 className="text-base font-display font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <Copy className="w-4 h-4 text-[var(--accent-primary)]" />
                  Copy Routine Schedule
                </h4>
                <button
                  onClick={() => setIsCopyModalOpen(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-sm"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                Copy all {safeTasks.length} time blocks from <strong className="text-[var(--accent-primary)] font-semibold">{activeDateFormatted}</strong> to upcoming dates:
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1.5">
                    Select Target Strategy
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setCopyToMultipleDays('single')}
                      className={`p-2 rounded-xl text-xs font-semibold border transition-colors ${
                        copyToMultipleDays === 'single'
                          ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/50 text-[var(--accent-primary)]'
                          : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Single Date
                    </button>
                    <button
                      type="button"
                      onClick={() => setCopyToMultipleDays('workdays')}
                      className={`p-2 rounded-xl text-xs font-semibold border transition-colors ${
                        copyToMultipleDays === 'workdays'
                          ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/50 text-[var(--accent-primary)]'
                          : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Next 5 Workdays
                    </button>
                    <button
                      type="button"
                      onClick={() => setCopyToMultipleDays('weekend')}
                      className={`p-2 rounded-xl text-xs font-semibold border transition-colors ${
                        copyToMultipleDays === 'weekend'
                          ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/50 text-[var(--accent-primary)]'
                          : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Next Weekend
                    </button>
                  </div>
                </div>

                {copyToMultipleDays === 'single' && (
                  <div>
                    <label className="block text-xs font-semibold uppercase text-[var(--text-secondary)] mb-1">
                      Destination Target Date
                    </label>
                    <input
                      type="date"
                      value={copyTargetDate}
                      onChange={(e) => setCopyTargetDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-primary)] text-sm font-mono focus:outline-hidden focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => setIsCopyModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-inset)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCopySchedule}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] transition-colors"
                >
                  {copyToMultipleDays === 'single' ? 'Copy Routine' : 'Copy to Selected Days'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* 7. CLEAR DAY ROUTINE CONFIRMATION MODAL */}
        {isClearModalOpen && (
          <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="modal-content bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl"
            >
              <h4 className="text-base font-display font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-red-500" />
                {clearScope === 'all'
                  ? 'Clear All Day-Wise Routines (0 Plans)?'
                  : `Clear Routine for ${formatYMDToDisplay(clearTargetDate || currentDate)}?`}
              </h4>
              <p className="text-xs text-[var(--text-secondary)]">
                {clearScope === 'all'
                  ? 'This will wipe all scheduled time blocks across all dates, resetting every day to 0 plans.'
                  : `This will remove all scheduled time blocks for ${clearTargetDate || currentDate}, leaving exactly 0 plans.`}
                {' '}<strong className="text-[var(--accent-primary)] font-semibold">Habits and 365-day heatmaps will remain 100% safe.</strong>
              </p>

              {/* Scope Switcher */}
              <div className="pt-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                  Clear Scope
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setClearScope('day')}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-colors text-center ${
                      clearScope === 'day'
                        ? 'bg-red-500/15 border-red-500/50 text-red-500 ring-1 ring-red-500/30'
                        : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                    }`}
                  >
                    This Day Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setClearScope('all')}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold border transition-colors text-center ${
                      clearScope === 'all'
                        ? 'bg-red-500/15 border-red-500/50 text-red-500 ring-1 ring-red-500/30'
                        : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                    }`}
                  >
                    All Days (0 Plans)
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => setIsClearModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-inset)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClearRoutine}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors"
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
