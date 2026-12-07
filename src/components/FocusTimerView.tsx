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
  FileSpreadsheet,
  Anchor
} from 'lucide-react';
import { formatSeconds, formatTime12h } from '../lib/utils';
import { 
  playCompletionChime, 
  soundMixer,
  playHapticClick,
  AmbientMixState
} from '../services/soundService';
import { TiltCard } from './motion/TiltCard';
import { MomentumFlowModal } from './MomentumFlowModal';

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
  const [isMomentumModalOpen, setIsMomentumModalOpen] = useState<boolean>(false);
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
  const timerWorkerRef = useRef<Worker | null>(null);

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
    timerWorkerRef.current?.postMessage({ command: 'reset' });
  };

  // Background Web Worker Initialization for Rock-Solid Accuracy off the UI thread
  useEffect(() => {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('../workers/timerWorker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent) => {
        const { type } = e.data || {};
        if (type === 'tick') {
          if (mode === 'stopwatch') {
            setStopwatchSeconds((prev) => prev + 1);
          } else {
            setRemainingSeconds((prev) => {
              if (prev <= 1) {
                handleSessionComplete();
                return 0;
              }
              return prev - 1;
            });
          }
        }
      };
      timerWorkerRef.current = worker;
    } catch (err) {
      console.warn('Worker initialization note (using interval backup):', err);
    }

    return () => {
      if (worker) {
        worker.terminate();
        timerWorkerRef.current = null;
      }
    };
  }, [mode, durationMinutes, selectedTaskId]);

  // Command Worker when isRunning or mode changes + interval fallback if worker fails
  useEffect(() => {
    let fallbackInterval: NodeJS.Timeout | null = null;

    if (isRunning) {
      if (timerWorkerRef.current) {
        timerWorkerRef.current.postMessage({
          command: 'start',
          mode: mode === 'stopwatch' ? 'stopwatch' : 'countdown',
        });
      } else {
        // Fallback interval
        fallbackInterval = setInterval(() => {
          if (mode === 'stopwatch') {
            setStopwatchSeconds((prev) => prev + 1);
          } else {
            setRemainingSeconds((prev) => {
              if (prev <= 1) {
                handleSessionComplete();
                return 0;
              }
              return prev - 1;
            });
          }
        }, 1000);
      }
    } else {
      if (timerWorkerRef.current) {
        timerWorkerRef.current.postMessage({ command: 'pause' });
      }
    }

    return () => {
      if (fallbackInterval) clearInterval(fallbackInterval);
    };
  }, [isRunning, mode, durationMinutes, selectedTaskId]);

  // Lock-screen Android mediaSession Integration
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        const active = safeTasks.find((t) => t.id === selectedTaskId);
        const taskName = active?.title || (mode === 'pomodoro' ? 'Deep Work Focus' : 'Zenith Stopwatch');
        const timeStr = mode === 'stopwatch' ? formatSeconds(stopwatchSeconds) : formatSeconds(remainingSeconds);

        navigator.mediaSession.metadata = new MediaMetadata({
          title: `${timeStr} — ${taskName}`,
          artist: 'Zenith Discipline OS',
          album: isRunning ? 'Focus Engine (Active)' : 'Focus Engine (Paused)',
          artwork: [
            { src: '/icon.svg', sizes: '512x512', type: 'image/svg+xml' },
          ],
        });

        navigator.mediaSession.playbackState = isRunning ? 'playing' : 'paused';

        navigator.mediaSession.setActionHandler('play', () => {
          setIsRunning(true);
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          setIsRunning(false);
        });
        navigator.mediaSession.setActionHandler('stop', () => {
          setIsRunning(false);
        });
      } catch (err) {
        console.warn('MediaSession handler note:', err);
      }
    }
  }, [isRunning, remainingSeconds, stopwatchSeconds, mode, selectedTaskId, safeTasks]);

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

    // Automatically open 15-Min Momentum Flow mini-checklist before entering rest break
    setIsMomentumModalOpen(true);
  };

  const handleTogglePlay = () => {
    playHapticClick('thock');
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    playHapticClick('crisp');
    setIsRunning(false);
    timerWorkerRef.current?.postMessage({ command: 'reset' });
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
        tiltIntensity={0}
        highContrast={highContrast}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 flex items-center justify-center text-[var(--accent-primary)]">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-xl font-medium text-[var(--text-primary)] tracking-tight">
                  Focus Engine &amp; Soundscapes
                </h2>
                {isRunning && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]">
                    <Activity className="w-3.5 h-3.5" /> Active
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Procedural multi-track audio mixer, 40Hz binaural beats, and Picture-in-Picture timer.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => { playHapticClick('thock'); setIsMomentumModalOpen(true); }}
              className="px-3.5 py-2 rounded-xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber)]/30 text-[var(--accent-amber)] text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Open 15-Min Momentum Flow task batching drawer"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Momentum Flow</span>
            </button>

            <button
              onClick={handlePopOutPiP}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
                isPipActive
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
              title="Pop-out floating timer (PiP)"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isPipActive ? 'PiP Active' : 'Floating Timer (PiP)'}</span>
            </button>

            <div className="px-3.5 py-2 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-xs font-medium flex items-center gap-2">
              <Flame className="w-3.5 h-3.5 text-[var(--accent-amber)] fill-current" />
              <span className="text-[var(--text-muted)]">
                Completed: <strong className="text-[var(--text-primary)] font-mono tabular-nums">{completedSessions}</strong>
              </span>
            </div>

            <button
              onClick={toggleFullscreen}
              className="p-2.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Zen Mode'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </TiltCard>

      {/* Main Focus Control Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Timer Dial & Controls */}
        <div className="lg:col-span-7 p-8 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex flex-col items-center justify-center relative overflow-hidden">
          {/* Mode Selector Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mb-8 p-1.5 bg-[var(--bg-inset)] rounded-2xl border border-[var(--border-hairline)] max-w-full">
            <button
              onClick={() => handleModeSelect('pomodoro', 25)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                mode === 'pomodoro' && durationMinutes === 25
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> 25m Focus
            </button>
            <button
              onClick={() => handleModeSelect('pomodoro', 50)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                mode === 'pomodoro' && durationMinutes === 50
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Brain className="w-3.5 h-3.5" /> 50m Deep Work
            </button>
            <button
              onClick={() => handleModeSelect('short_break', 5)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                mode === 'short_break'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Coffee className="w-3.5 h-3.5" /> 5m Break
            </button>
            <button
              onClick={() => handleModeSelect('stopwatch', 0)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                mode === 'stopwatch'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" /> Stopwatch
            </button>
          </div>

          {/* Circular Countdown Ring */}
          <div className="relative flex items-center justify-center my-4">
            <svg width="320" height="320" className="transform -rotate-90">
              <circle
                cx="160"
                cy="160"
                r={radius}
                stroke="var(--bg-inset)"
                strokeWidth="10"
                className="fill-none"
              />
              <circle
                cx="160"
                cy="160"
                r={radius}
                stroke="var(--accent-primary)"
                strokeWidth="10"
                strokeDasharray={2 * Math.PI * radius}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out fill-none"
              />
            </svg>

            {/* Center Content */}
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="font-mono tabular-nums text-5xl sm:text-6xl font-semibold text-[var(--text-primary)] tracking-tight">
                {timeDisplay}
              </span>
              <span className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)] mt-2">
                {isRunning ? (mode === 'stopwatch' ? 'Elapsed' : 'Remaining') : 'Paused'}
              </span>

              {activeTask && (
                <div className="mt-3 max-w-[200px] truncate px-3 py-1 rounded-lg bg-[var(--bg-inset)] text-[11px] font-semibold text-[var(--accent-primary)]">
                  {activeTask.title}
                </div>
              )}
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex items-center gap-3.5 mt-6">
            <button
              onClick={handleTogglePlay}
              className={`px-8 py-3.5 rounded-xl font-semibold text-sm flex items-center gap-2.5 transition-colors ${
                isRunning
                  ? 'bg-[var(--accent-amber)] text-[#0d0f0e]'
                  : 'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)]'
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
            </button>

            <button
              onClick={handleReset}
              className="p-3.5 rounded-xl bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>

            {mode !== 'stopwatch' && (
              <button
                onClick={handleAddFiveMinutes}
                className="px-4 py-3.5 rounded-xl bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] font-mono tabular-nums text-xs font-semibold transition-colors"
                title="Add 5 minutes"
              >
                +5m
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Linked Task + Soundscape Mixer Panel */}
        <div className="lg:col-span-5 space-y-6">
          {/* Linked Routine Block */}
          <TiltCard
            tiltIntensity={0}
            highContrast={highContrast}
            interactive={false}
          >
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <Target className="w-4 h-4 text-[var(--accent-primary)]" /> Linked Routine Block
                </h3>
                {activeTask && (
                  <span className="text-xs font-mono tabular-nums text-[var(--accent-primary)]">
                    {formatTime12h(activeTask.startTime)} - {formatTime12h(activeTask.endTime)}
                  </span>
                )}
              </div>

              <select
                value={selectedTaskId}
                onChange={(e) => { playHapticClick('crisp'); setSelectedTaskId(e.target.value); }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-inset)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] focus:outline-hidden focus:border-[var(--accent-primary)]"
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
                <button
                  onClick={handleMarkTaskComplete}
                  disabled={activeTask.status === 'completed'}
                  className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                    activeTask.status === 'completed'
                      ? 'bg-[var(--bg-inset)] text-[var(--text-muted)] cursor-not-allowed'
                      : 'bg-[var(--accent-primary-soft)] hover:opacity-90 border border-[var(--accent-primary)]/30 text-[var(--accent-primary)]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{activeTask.status === 'completed' ? 'Task Completed' : 'Mark Task as Completed'}</span>
                </button>
              )}
            </div>
          </TiltCard>

          {/* Collapsible Multi-Track Ambient Audio Mixer Panel */}
          <TiltCard
            tiltIntensity={0}
            highContrast={highContrast}
            interactive={false}
          >
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => { playHapticClick('crisp'); setIsMixerExpanded(!isMixerExpanded); }}
                  className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors text-left"
                >
                  <Headphones className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span>Soundscape Mixer</span>
                  {isMixerExpanded ? <ChevronUp className="w-4 h-4 text-[var(--text-muted)]" /> : <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleToggleMute}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 transition-colors border ${
                      mixerState.isMuted
                        ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                        : 'bg-[var(--bg-inset)] text-[var(--text-secondary)] border-[var(--border-hairline)]'
                    }`}
                    title={mixerState.isMuted ? 'Unmute Audio' : 'Smooth Fade Mute'}
                  >
                    {mixerState.isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />}
                    <span>{mixerState.isMuted ? 'Muted' : 'Mute All'}</span>
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {isMixerExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4 overflow-hidden"
                  >
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium text-[var(--text-muted)] block">Soundscape Presets</span>
                      <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                        {[
                          { id: '40hz_gamma', label: '40Hz Alpha' },
                          { id: 'zen_rain', label: 'Ambient Rain' },
                          { id: 'ocean_breeze', label: 'Ocean Surf' },
                          { id: 'coffee_shop', label: 'Coffee Cafe' },
                          { id: 'deep_monk', label: 'Deep Monk' },
                          { id: 'mute', label: 'Silent Mute' },
                        ].map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => applyPreset(p.id)}
                            className={`px-2 py-1.5 rounded-lg border font-medium transition-colors truncate text-center ${
                              mixerState.activePreset === p.id && !mixerState.isMuted
                                ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold'
                                : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3.5 pt-3 border-t border-[var(--border-hairline)]">
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[var(--text-secondary)] font-medium flex items-center gap-1.5">
                            <CloudRain className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Ambient Rain
                          </span>
                          <span className="font-mono tabular-nums text-[var(--text-primary)] text-[11px] font-semibold">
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
                          className="w-full accent-[var(--accent-primary)] h-1.5 bg-[var(--bg-inset)] rounded-lg cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[var(--text-secondary)] font-medium flex items-center gap-1.5">
                            <Waves className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Ocean Waves
                          </span>
                          <span className="font-mono tabular-nums text-[var(--text-primary)] text-[11px] font-semibold">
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
                          className="w-full accent-[var(--accent-primary)] h-1.5 bg-[var(--bg-inset)] rounded-lg cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[var(--text-secondary)] font-medium flex items-center gap-1.5">
                            <Radio className="w-3.5 h-3.5 text-[var(--accent-amber)]" /> 40Hz Alpha Binaural Beats
                          </span>
                          <span className="font-mono tabular-nums text-[var(--text-primary)] text-[11px] font-semibold">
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
                          className="w-full accent-[var(--accent-primary)] h-1.5 bg-[var(--bg-inset)] rounded-lg cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-[var(--text-secondary)] font-medium flex items-center gap-1.5">
                            <Coffee className="w-3.5 h-3.5 text-[var(--accent-amber)]" /> Coffee Shop White Noise
                          </span>
                          <span className="font-mono tabular-nums text-[var(--text-primary)] text-[11px] font-semibold">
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
                          className="w-full accent-[var(--accent-amber)] h-1.5 bg-[var(--bg-inset)] rounded-lg cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 flex-1">
                        <Volume2 className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.02"
                          value={mixerState.masterVolume}
                          onChange={(e) => updateMixerChannel('masterVolume', parseFloat(e.target.value))}
                          className="w-full accent-[var(--accent-primary)] cursor-pointer"
                        />
                        <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] w-10 text-right">
                          {Math.round(mixerState.masterVolume * 100)}%
                        </span>
                      </div>

                      <button
                        onClick={handleToggleMute}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors ${
                          mixerState.isMuted
                            ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                            : 'bg-[var(--bg-inset)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
                        }`}
                      >
                        {mixerState.isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        <span>{mixerState.isMuted ? 'Resume' : 'Pause All'}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </TiltCard>
        </div>
      </div>

      {/* Session Retrospective Logger */}
      <div className="p-6 sm:p-7 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-base font-medium text-[var(--text-primary)]">
                Recent Focus Sprints
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Completed immersion periods, durations, and focus ratings.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
              {focusLogs.length} Total Sprints
            </span>

            {focusLogs.length > 0 && (
              <button
                onClick={handleExportCSV}
                className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/30 text-[var(--accent-primary)] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                title="Export all completed sprints to CSV file"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            )}
          </div>
        </div>

        {focusLogs.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-[var(--bg-inset)] border border-dashed border-[var(--border-hairline)]">
            <Clock className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2 opacity-60" />
            <p className="text-xs font-medium text-[var(--text-muted)]">
              No sessions logged yet. Complete a Pomodoro or Deep Work block to record your first sprint.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--bg-inset)] border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-4 font-semibold">Task Name / Sprint Title</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Duration</th>
                  <th className="py-3 px-4 font-semibold text-right">Focus Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {focusLogs.slice(0, 15).map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[var(--bg-inset)]/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                      {log.taskName || log.taskTitle || 'Deep Focus Sprint'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs text-[var(--text-muted)] capitalize">
                        {(log.category || 'deep_work').replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[var(--accent-primary)] whitespace-nowrap">
                      {log.durationMinutes} mins
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= (log.focusRating || log.rating || 5)
                                ? 'text-[var(--accent-amber)] fill-current'
                                : 'text-[var(--border-strong)]'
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

      {/* 15-Min Momentum Flow Mini-Checklist Modal Drawer */}
      <MomentumFlowModal
        isOpen={isMomentumModalOpen}
        onClose={() => setIsMomentumModalOpen(false)}
        onSelectNextMode={(nextMode, mins) => {
          handleModeSelect(nextMode, mins);
        }}
      />
    </div>
  );
};
