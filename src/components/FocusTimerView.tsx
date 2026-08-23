import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RoutineTask, FocusModeType, UserProfile, FocusSessionLog } from '../types';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Plus, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Minimize2, 
  CheckCircle2, 
  Sparkles, 
  Flame, 
  Brain, 
  Coffee, 
  Clock, 
  Waves, 
  CloudRain, 
  Activity, 
  Zap,
  Target,
  Sliders,
  Radio,
  Headphones,
  ExternalLink,
  Star,
  History,
  Check,
  Download,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatSeconds, formatTime12h } from '../lib/utils';
import { 
  playCompletionChime, 
  soundMixer,
  playHapticClick,
  AmbientMixState
} from '../services/soundService';
import { TiltCard } from './motion/TiltCard';

interface FocusTimerViewProps {
  tasks: RoutineTask[];
  onUpdateTasks: (tasks: RoutineTask[]) => void;
  currentUser: UserProfile | null;
  onUpdateUser: (user: UserProfile) => void;
  initialTaskId?: string;
  highContrast?: boolean;
  onCompleteSession?: (minutes: number, taskId?: string) => void;
  focusLogs?: FocusSessionLog[];
  onLogSession?: (log: FocusSessionLog) => void;
}

export const FocusTimerView: React.FC<FocusTimerViewProps> = ({
  tasks = [],
  onUpdateTasks,
  currentUser,
  onUpdateUser,
  initialTaskId,
  highContrast = false,
  onCompleteSession,
  focusLogs = [],
  onLogSession,
}) => {
  const safeTasks = Array.isArray(tasks) ? tasks : [];

  // Preset modes
  const [mode, setMode] = useState<FocusModeType>('pomodoro');
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    initialTaskId || (safeTasks.find(t => t.status === 'in_progress')?.id || safeTasks[0]?.id || '')
  );
  
  // Ambient Sound Mixer State
  const [mixerState, setMixerState] = useState<AmbientMixState>({
    rain: 0,
    whitenoise: 0,
    ocean: 0,
    binaural: 0.35,
    masterVolume: 0.65,
    activePreset: '40hz_gamma',
    isMuted: false,
  });
  
  const [isMixerExpanded, setIsMixerExpanded] = useState<boolean>(true);
  const [completedSessions, setCompletedSessions] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);
  const [isPipActive, setIsPipActive] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);

  // Sync selected task if initialTaskId changes
  useEffect(() => {
    if (initialTaskId) {
      setSelectedTaskId(initialTaskId);
    }
  }, [initialTaskId]);

  // Mode change handler
  const handleModeSelect = (newMode: FocusModeType, minutes: number) => {
    playHapticClick('thock');
    setIsRunning(false);
    setMode(newMode);
    setDurationMinutes(minutes);
    setRemainingSeconds(minutes * 60);
    setStopwatchSeconds(0);
  };

  // Timer Tick effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isRunning) {
      if (mode === 'stopwatch') {
        interval = setInterval(() => {
          setStopwatchSeconds((prev) => prev + 1);
        }, 1000);
      } else {
        interval = setInterval(() => {
          setRemainingSeconds((prev) => {
            if (prev <= 1) {
              handleSessionComplete();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, mode, durationMinutes, selectedTaskId]);

  // Ambient sound mixer sync
  useEffect(() => {
    if (isRunning) {
      soundMixer.start(mixerState);
    } else {
      soundMixer.stop();
    }
    return () => {
      soundMixer.stop();
    };
  }, [isRunning]);

  // Update mixer state live
  const updateMixerChannel = (channel: keyof AmbientMixState, value: number | string | boolean) => {
    setMixerState((prev) => {
      const updated = { ...prev, [channel]: value, activePreset: 'custom' };
      if (isRunning) {
        soundMixer.updateChannels(updated);
      }
      return updated;
    });
  };

  // Toggle Master Mute with smooth fade
  const handleToggleMute = () => {
    playHapticClick('crisp');
    setMixerState((prev) => {
      const nextMuted = !prev.isMuted;
      soundMixer.smoothMute(nextMuted, prev.masterVolume);
      const updated = { ...prev, isMuted: nextMuted };
      if (isRunning) {
        soundMixer.updateChannels(updated);
      }
      return updated;
    });
  };

  // Apply Sound Presets
  const applyPreset = (presetName: string) => {
    playHapticClick('crisp');
    let newState: AmbientMixState;
    switch (presetName) {
      case '40hz_gamma':
        newState = { rain: 0, whitenoise: 0.08, ocean: 0, binaural: 0.55, masterVolume: 0.7, activePreset: '40hz_gamma', isMuted: false };
        break;
      case 'ocean_breeze':
        newState = { rain: 0.15, whitenoise: 0, ocean: 0.65, binaural: 0.2, masterVolume: 0.65, activePreset: 'ocean_breeze', isMuted: false };
        break;
      case 'zen_rain':
        newState = { rain: 0.7, whitenoise: 0, ocean: 0.15, binaural: 0.25, masterVolume: 0.65, activePreset: 'zen_rain', isMuted: false };
        break;
      case 'coffee_shop':
        newState = { rain: 0, whitenoise: 0.65, ocean: 0, binaural: 0.2, masterVolume: 0.6, activePreset: 'coffee_shop', isMuted: false };
        break;
      case 'deep_monk':
        newState = { rain: 0.35, whitenoise: 0, ocean: 0.35, binaural: 0.55, masterVolume: 0.75, activePreset: 'deep_monk', isMuted: false };
        break;
      case 'mute':
      default:
        newState = { rain: 0, whitenoise: 0, ocean: 0, binaural: 0, masterVolume: 0, activePreset: 'mute', isMuted: true };
        break;
    }
    setMixerState(newState);
    if (isRunning) {
      soundMixer.updateChannels(newState);
    }
  };

  // Handle Session Completion
  const handleSessionComplete = () => {
    setIsRunning(false);
    soundMixer.stop();
    playCompletionChime();

    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.6 },
    });

    setCompletedSessions((prev) => prev + 1);

    const sessionMins = durationMinutes > 0 ? durationMinutes : Math.max(1, Math.round(stopwatchSeconds / 60));
    const activeTask = safeTasks.find((t) => t.id === selectedTaskId);

    // Create session log
    const now = new Date();
    const formattedTimestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    const taskNameStr = activeTask?.title || (mode === 'pomodoro' ? `${durationMinutes}m Deep Focus Block` : 'Open Stopwatch Session');

    const newLog: FocusSessionLog = {
      id: `focus_${Date.now()}`,
      timestamp: formattedTimestamp,
      taskName: taskNameStr,
      taskTitle: taskNameStr,
      durationMinutes: sessionMins,
      taskId: selectedTaskId || undefined,
      category: activeTask?.category || 'deep_work',
      rating: 5,
      focusRating: 5,
    };

    if (onLogSession) {
      onLogSession(newLog);
    }

    if (onCompleteSession) {
      onCompleteSession(sessionMins, selectedTaskId);
    }

    if (currentUser) {
      const updatedUser: UserProfile = {
        ...currentUser,
        totalFocusMinutes: (currentUser.totalFocusMinutes || 0) + sessionMins,
      };
      onUpdateUser(updatedUser);
    }

    if (selectedTaskId) {
      const updated = safeTasks.map((t) =>
        t.id === selectedTaskId ? { ...t, status: 'completed' as const } : t
      );
      onUpdateTasks(updated);
    }
  };

  const handleTogglePlay = () => {
    playHapticClick('thock');
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    playHapticClick('crisp');
    setIsRunning(false);
    if (mode === 'stopwatch') {
      setStopwatchSeconds(0);
    } else {
      setRemainingSeconds(durationMinutes * 60);
    }
  };

  const handleAddFiveMinutes = () => {
    playHapticClick('crisp');
    setRemainingSeconds((prev) => prev + 300);
  };

  const handleMarkTaskComplete = () => {
    if (!selectedTaskId) return;
    playHapticClick('thock');
    const updated = safeTasks.map((t) =>
      t.id === selectedTaskId ? { ...t, status: 'completed' as const } : t
    );
    onUpdateTasks(updated);
    confetti({ particleCount: 60, spread: 50, origin: { y: 0.7 } });
  };

  const toggleFullscreen = () => {
    playHapticClick('crisp');
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Picture-in-Picture (PiP) Offscreen Canvas Rendering (Exact 320x180 dimensions)
  const activeTask = safeTasks.find((t) => t.id === selectedTaskId);
  const timeDisplay = mode === 'stopwatch' ? formatSeconds(stopwatchSeconds) : formatSeconds(remainingSeconds);

  useEffect(() => {
    const canvas = pipCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 320;
    const h = 180;
    canvas.width = w;
    canvas.height = h;

    // Background Rich Dark Slate Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#030712');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle Outer Frame Line
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // Circular Progress Arc (Centered on PiP window)
    const totalSecs = durationMinutes * 60;
    const prog = mode === 'stopwatch' ? 1 : totalSecs > 0 ? (totalSecs - remainingSeconds) / totalSecs : 0;

    const arcCenterX = 160;
    const arcCenterY = 76;
    const arcRadius = 46;

    // Background track ring
    ctx.save();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(arcCenterX, arcCenterY, arcRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Active progress ring with neon glow
    ctx.strokeStyle = isRunning ? '#06b6d4' : '#f59e0b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(arcCenterX, arcCenterY, arcRadius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.stroke();
    ctx.restore();

    // Digital Countdown Timer Text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px monospace, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(timeDisplay, arcCenterX, arcCenterY);

    // Status Indicator Badge at Top
    ctx.fillStyle = isRunning ? '#10b981' : '#f59e0b';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(isRunning ? '● LIVE IMMERSION' : '❚❚ PAUSED', arcCenterX, 18);

    // Task Name Text at Bottom
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px sans-serif';
    const taskName = activeTask?.title || (mode === 'pomodoro' ? `${durationMinutes}m Deep Work` : 'Stopwatch Flow');
    const truncated = taskName.length > 28 ? taskName.substring(0, 25) + '...' : taskName;
    ctx.fillText(truncated, arcCenterX, 142);

    // Bottom Subtitle Tag
    ctx.fillStyle = '#06b6d4';
    ctx.font = '9px sans-serif';
    ctx.fillText('ZENITH PROTOCOL • FOCUS PiP', arcCenterX, 162);
  }, [timeDisplay, isRunning, mode, durationMinutes, activeTask, remainingSeconds, stopwatchSeconds]);

  // Launch Picture-in-Picture Engine
  const handlePopOutPiP = async () => {
    playHapticClick('thock');
    try {
      const canvas = pipCanvasRef.current;
      if (!canvas) return;

      if (!pipVideoRef.current) {
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        pipVideoRef.current = video;
      }

      const video = pipVideoRef.current;

      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPipActive(false);
        return;
      }

      // Capture stream from 320x180 canvas
      const stream = (canvas as HTMLCanvasElement & { captureStream: (fps?: number) => MediaStream }).captureStream(30);
      video.srcObject = stream;
      await video.play();
      await video.requestPictureInPicture();
      setIsPipActive(true);

      video.addEventListener('leavepictureinpicture', () => {
        setIsPipActive(false);
      }, { once: true });
    } catch (err) {
      console.warn('PiP launch notice:', err);
    }
  };

  // CSV Export Handler
  const handleExportCSV = () => {
    playHapticClick('crisp');
    if (!focusLogs || focusLogs.length === 0) return;

    const headers = ['ID', 'Timestamp', 'Task Name', 'Duration (mins)', 'Category', 'Focus Rating'];
    const rows = focusLogs.map((log) => [
      `"${log.id}"`,
      `"${log.timestamp}"`,
      `"${(log.taskName || log.taskTitle || 'Deep Focus').replace(/"/g, '""')}"`,
      log.durationMinutes,
      `"${log.category || 'deep_work'}"`,
      log.focusRating || log.rating || 5,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `zenith_focus_sprints_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Calculations for circular progress
  const totalSecondsForMode = durationMinutes * 60;
  const progress =
    mode === 'stopwatch'
      ? 100
      : totalSecondsForMode > 0
      ? Math.max(0, Math.min(100, ((totalSecondsForMode - remainingSeconds) / totalSecondsForMode) * 100))
      : 0;

  const radius = 130;
  const strokeDashoffset = 2 * Math.PI * radius - (progress / 100) * (2 * Math.PI * radius);

  return (
    <div
      ref={containerRef}
      className={`space-y-6 transition-all duration-300 ${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#020617] text-white p-8 flex flex-col justify-center items-center overflow-y-auto'
          : ''
      }`}
    >
      {/* Off-screen HTML5 Canvas (320x180) and Video for Picture-in-Picture */}
      <canvas
        ref={pipCanvasRef}
        width={320}
        height={180}
        className="hidden"
        aria-hidden="true"
      />

      {/* Header Banner */}
      <TiltCard
        tiltIntensity={6}
        glowBorder={true}
        glowColor="cyan"
        highContrast={highContrast}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 via-indigo-600 to-sky-500 flex items-center justify-center text-white shadow-lg shadow-cyan-500/25">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Focus Engine & Soundscapes
                </h2>
                {isRunning && (
                  <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 animate-pulse">
                    <Activity className="w-3 h-3" /> Live
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Procedural multi-track audio mixer, 40Hz binaural beats, and Picture-in-Picture floating mini timer.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Pop-Out Picture-in-Picture Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handlePopOutPiP}
              className={`px-3.5 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2 transition-all shadow-sm ${
                isPipActive
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-cyan-500/20'
                  : 'bg-slate-100 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-cyan-500'
              }`}
              title="Pop-out floating timer (PiP) to keep countdown visible over other apps"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isPipActive ? 'PiP Timer Active' : 'Pop-out Floating Timer (PiP)'}</span>
            </motion.button>

            <div className="px-3.5 py-2 rounded-2xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs font-semibold flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-500 fill-orange-500" />
              <span className="text-slate-600 dark:text-slate-300">
                Completed: <strong className="text-cyan-600 dark:text-cyan-400 font-mono">{completedSessions}</strong>
              </span>
            </div>

            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={toggleFullscreen}
              className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-cyan-500 transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Zen Mode'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </motion.button>
          </div>
        </div>
      </TiltCard>

      {/* Main Focus Control Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Timer Dial & Controls */}
        <div className="lg:col-span-7 p-8 rounded-3xl bg-white/80 dark:bg-[#0b1329]/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-xl flex flex-col items-center justify-center relative overflow-hidden">
          {/* Ambient Glow */}
          <div
            className={`absolute w-72 h-72 rounded-full blur-3xl -z-10 transition-opacity duration-700 pointer-events-none select-none ${
              isRunning ? 'bg-cyan-500/20 opacity-100' : 'bg-indigo-500/10 opacity-30'
            }`}
          />

          {/* Mode Selector Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8 p-1.5 bg-slate-100 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 max-w-full">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => handleModeSelect('pomodoro', 25)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                mode === 'pomodoro' && durationMinutes === 25
                  ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md shadow-cyan-500/20'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> 25m Focus
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => handleModeSelect('pomodoro', 50)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                mode === 'pomodoro' && durationMinutes === 50
                  ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md shadow-cyan-500/20'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Brain className="w-3.5 h-3.5" /> 50m Deep Work
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => handleModeSelect('short_break', 5)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                mode === 'short_break'
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Coffee className="w-3.5 h-3.5" /> 5m Break
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => handleModeSelect('stopwatch', 0)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                mode === 'stopwatch'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> Stopwatch
            </motion.button>
          </div>

          {/* Circular Countdown Ring */}
          <div className="relative flex items-center justify-center my-4">
            <svg width="320" height="320" className="transform -rotate-90">
              <circle
                cx="160"
                cy="160"
                r={radius}
                stroke="currentColor"
                strokeWidth="10"
                className="text-slate-100 dark:text-slate-800/80 fill-none"
              />
              <circle
                cx="160"
                cy="160"
                r={radius}
                stroke="currentColor"
                strokeWidth="10"
                strokeDasharray={2 * Math.PI * radius}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="text-cyan-500 dark:text-cyan-400 transition-all duration-1000 ease-out fill-none drop-shadow-[0_0_12px_rgba(6,182,212,0.5)]"
              />
            </svg>

            {/* Center Content */}
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="font-mono text-5xl sm:text-6xl font-black text-slate-900 dark:text-white tracking-tight">
                {timeDisplay}
              </span>
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-400 mt-2">
                {isRunning ? (mode === 'stopwatch' ? 'Elapsed' : 'Remaining') : 'Paused'}
              </span>

              {activeTask && (
                <div className="mt-3 max-w-[200px] truncate px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-[11px] font-bold text-cyan-600 dark:text-cyan-300">
                  {activeTask.title}
                </div>
              )}
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex items-center gap-4 mt-6">
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={handleTogglePlay}
              className={`px-8 py-4 rounded-2xl font-bold text-sm flex items-center gap-2.5 shadow-xl transition-all ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/30'
                  : 'bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 text-white shadow-cyan-500/30'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-5 h-5 fill-current" />
                  <span>Pause Focus</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" />
                  <span>Start Focus Session</span>
                </>
              )}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={handleReset}
              className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </motion.button>

            {mode !== 'stopwatch' && (
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={handleAddFiveMinutes}
                className="px-4 py-4 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 font-mono text-xs font-bold transition-colors shadow-sm"
                title="Add 5 minutes"
              >
                +5m
              </motion.button>
            )}
          </div>
        </div>

        {/* Right Column: Linked Task + Soundscape Mixer Panel */}
        <div className="lg:col-span-5 space-y-6">
          {/* Linked Routine Block */}
          <TiltCard
            tiltIntensity={6}
            highContrast={highContrast}
            interactive={false}
          >
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Target className="w-4 h-4 text-cyan-500" /> Linked Routine Block
                </h3>
                {activeTask && (
                  <span className="text-[10px] uppercase font-bold text-cyan-600 dark:text-cyan-400">
                    {formatTime12h(activeTask.startTime)} - {formatTime12h(activeTask.endTime)}
                  </span>
                )}
              </div>

              <select
                value={selectedTaskId}
                onChange={(e) => { playHapticClick('crisp'); setSelectedTaskId(e.target.value); }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500/50"
              >
                <option value="">-- No specific task (Open Session) --</option>
                {safeTasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.status === 'completed' ? '✓ ' : ''}
                    {task.title} ({formatTime12h(task.startTime)} - {formatTime12h(task.endTime)})
                  </option>
                ))}
              </select>

              {activeTask && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleMarkTaskComplete}
                  disabled={activeTask.status === 'completed'}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    activeTask.status === 'completed'
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                      : 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{activeTask.status === 'completed' ? 'Task Completed' : 'Mark Task as Completed'}</span>
                </motion.button>
              )}
            </div>
          </TiltCard>

          {/* Collapsible Multi-Track Ambient Audio Mixer Panel */}
          <TiltCard
            tiltIntensity={6}
            highContrast={highContrast}
            interactive={false}
          >
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => { playHapticClick('crisp'); setIsMixerExpanded(!isMixerExpanded); }}
                  className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white hover:text-cyan-500 transition-colors text-left"
                >
                  <Headphones className="w-4 h-4 text-cyan-400" />
                  <span>Soundscape Mixer</span>
                  {isMixerExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </button>

                <div className="flex items-center gap-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleToggleMute}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all border ${
                      mixerState.isMuted
                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                    title={mixerState.isMuted ? 'Unmute Audio' : 'Smooth Fade Mute'}
                  >
                    {mixerState.isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                    <span>{mixerState.isMuted ? 'Muted' : 'Mute All'}</span>
                  </motion.button>

                  <span className="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800 hidden sm:inline-block">
                    4-Track
                  </span>
                </div>
              </div>

              {/* Collapsible Content */}
              <AnimatePresence>
                {isMixerExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4 overflow-hidden"
                  >
                    {/* Quick Atmosphere Presets */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-slate-400 block">Soundscape Presets</span>
                      <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                        {[
                          { id: '40hz_gamma', label: '📻 40Hz Alpha' },
                          { id: 'zen_rain', label: '🌧️ Ambient Rain' },
                          { id: 'ocean_breeze', label: '🌊 Ocean Surf' },
                          { id: 'coffee_shop', label: '☕ Coffee Cafe' },
                          { id: 'deep_monk', label: '🧘 Deep Monk' },
                          { id: 'mute', label: '🔇 Silent Mute' },
                        ].map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => applyPreset(p.id)}
                            className={`px-2 py-1.5 rounded-lg border font-semibold transition-colors truncate text-center ${
                              mixerState.activePreset === p.id && !mixerState.isMuted
                                ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                                : 'bg-slate-100 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 4 Multi-Channel Track Volume Sliders (0-100%) */}
                    <div className="space-y-3.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      {/* Track 1: 🌧️ Ambient Rain */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5">
                            <CloudRain className="w-3.5 h-3.5 text-sky-400" /> 🌧️ Ambient Rain
                          </span>
                          <span className="font-mono text-sky-500 dark:text-sky-400 text-[11px] font-bold">
                            {Math.round(mixerState.rain * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={mixerState.rain}
                          onChange={(e) => updateMixerChannel('rain', parseFloat(e.target.value))}
                          className="w-full accent-sky-500 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                        />
                      </div>

                      {/* Track 2: 🌊 Ocean Waves */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5">
                            <Waves className="w-3.5 h-3.5 text-teal-400" /> 🌊 Ocean Waves
                          </span>
                          <span className="font-mono text-teal-500 dark:text-teal-400 text-[11px] font-bold">
                            {Math.round(mixerState.ocean * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={mixerState.ocean}
                          onChange={(e) => updateMixerChannel('ocean', parseFloat(e.target.value))}
                          className="w-full accent-teal-500 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                        />
                      </div>

                      {/* Track 3: 📻 40Hz Alpha Binaural Beats */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5">
                            <Radio className="w-3.5 h-3.5 text-cyan-400" /> 📻 40Hz Alpha Binaural Beats
                          </span>
                          <span className="font-mono text-cyan-500 dark:text-cyan-400 text-[11px] font-bold">
                            {Math.round(mixerState.binaural * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={mixerState.binaural}
                          onChange={(e) => updateMixerChannel('binaural', parseFloat(e.target.value))}
                          className="w-full accent-cyan-500 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                        />
                      </div>

                      {/* Track 4: ☕ Coffee Shop White Noise */}
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5">
                            <Coffee className="w-3.5 h-3.5 text-amber-400" /> ☕ Coffee Shop White Noise
                          </span>
                          <span className="font-mono text-amber-500 dark:text-amber-400 text-[11px] font-bold">
                            {Math.round(mixerState.whitenoise * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={mixerState.whitenoise}
                          onChange={(e) => updateMixerChannel('whitenoise', parseFloat(e.target.value))}
                          className="w-full accent-amber-500 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Master Volume Slider & Pause/Mute All */}
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 flex-1">
                        <Volume2 className="w-4 h-4 text-slate-400 shrink-0" />
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.02"
                          value={mixerState.masterVolume}
                          onChange={(e) => updateMixerChannel('masterVolume', parseFloat(e.target.value))}
                          className="w-full accent-cyan-500 cursor-pointer"
                        />
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 w-10 text-right">
                          {Math.round(mixerState.masterVolume * 100)}%
                        </span>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={handleToggleMute}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors ${
                          mixerState.isMuted
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {mixerState.isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>{mixerState.isMuted ? 'Resume' : 'Pause All'}</span>
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </TiltCard>
        </div>
      </div>

      {/* Session Retrospective Logger - Recent Focus Sprints History Table */}
      <div className="p-6 rounded-3xl bg-white/80 dark:bg-[#0b1329]/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center font-bold">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Focus Sprints
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audited telemetry of completed immersion periods, durations, and focus ratings.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {focusLogs.length} Total Sprints
            </span>

            {focusLogs.length > 0 && (
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={handleExportCSV}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
                title="Export all completed sprints to CSV file"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </motion.button>
            )}
          </div>
        </div>

        {focusLogs.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-dashed border-slate-200 dark:border-slate-800">
            <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-60" />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              No sessions logged yet. Complete a Pomodoro or Deep Work timer block to automatically record your first sprint!
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-bold">Timestamp</th>
                  <th className="py-3 px-4 font-bold">Task Name / Sprint Title</th>
                  <th className="py-3 px-4 font-bold">Category</th>
                  <th className="py-3 px-4 font-bold">Duration</th>
                  <th className="py-3 px-4 font-bold text-right">Focus Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {focusLogs.slice(0, 15).map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                      {log.taskName || log.taskTitle || 'Deep Focus Sprint'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {log.category || 'deep_work'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
                      {log.durationMinutes} mins
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= (log.focusRating || log.rating || 5)
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-300 dark:text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
