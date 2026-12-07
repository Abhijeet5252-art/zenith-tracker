import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Download, 
  Copy, 
  Share2, 
  Flame, 
  CheckCircle2, 
  Sparkles, 
  Trophy, 
  Instagram, 
  Twitter, 
  Smartphone, 
  Monitor, 
  Square,
  Check
} from 'lucide-react';
import { HabitItem, UserProfile, DayHabitState } from '../types';
import { playHapticClick } from '../services/soundService';

export type ShareFormat = 'story' | 'landscape' | 'square'; // 9:16 | 16:9 | 1:1
export type ShareTheme = 'obsidian' | 'emerald' | 'sunset' | 'quartz';

interface SocialShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  streakCount: number;
  consistencyScore: number;
  selectedMonth: string;
  habits: HabitItem[];
  habitData: { [habitId: string]: DayHabitState };
  currentUser?: UserProfile | null;
  totalFocusMinutes?: number;
}

export const SocialShareModal: React.FC<SocialShareModalProps> = ({
  isOpen,
  onClose,
  streakCount = 1,
  consistencyScore = 85,
  selectedMonth = '2026-08',
  habits = [],
  habitData = {},
  currentUser,
  totalFocusMinutes = 120,
}) => {
  const [format, setFormat] = useState<ShareFormat>('story');
  const [theme, setTheme] = useState<ShareTheme>('emerald');
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Top 3 habits completed this month
  const topHabits = habits.slice(0, 3).map((h) => {
    const daysObj = habitData[h.id] || {};
    const count = Object.values(daysObj).filter(Boolean).length;
    return { name: h.name, count, target: h.targetDays || 25 };
  });

  const monthLabel = new Date(selectedMonth + '-01').toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // Render Canvas graphics whenever format or theme changes
  useEffect(() => {
    if (!isOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dimensions
    let width = 1080;
    let height = 1920;
    if (format === 'landscape') {
      width = 1200;
      height = 675;
    } else if (format === 'square') {
      width = 1080;
      height = 1080;
    }

    canvas.width = width;
    canvas.height = height;

    // 1. Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    if (theme === 'emerald') {
      bgGrad.addColorStop(0, '#0d1512');
      bgGrad.addColorStop(0.5, '#13241d');
      bgGrad.addColorStop(1, '#090d0b');
    } else if (theme === 'sunset') {
      bgGrad.addColorStop(0, '#1c120d');
      bgGrad.addColorStop(0.5, '#2d1c13');
      bgGrad.addColorStop(1, '#120b08');
    } else if (theme === 'quartz') {
      bgGrad.addColorStop(0, '#f6f4ef');
      bgGrad.addColorStop(0.5, '#efece4');
      bgGrad.addColorStop(1, '#f6f4ef');
    } else {
      // Obsidian
      bgGrad.addColorStop(0, '#0d0f0e');
      bgGrad.addColorStop(0.5, '#141715');
      bgGrad.addColorStop(1, '#0d0f0e');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Subtle Grid overlay pattern
    ctx.strokeStyle = theme === 'quartz' ? 'rgba(28, 30, 28, 0.05)' : 'rgba(236, 234, 228, 0.04)';
    ctx.lineWidth = 1;
    const gridSize = 60;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 3. Glowing Accent Orbs
    const orbGrad = ctx.createRadialGradient(width * 0.8, height * 0.2, 20, width * 0.8, height * 0.2, width * 0.5);
    const accentColor = theme === 'emerald' ? '#78b896' : theme === 'sunset' ? '#e0a958' : theme === 'quartz' ? '#2f6f52' : '#78b896';
    orbGrad.addColorStop(0, accentColor + '28');
    orbGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = orbGrad;
    ctx.fillRect(0, 0, width, height);

    // 4. Border Frame
    ctx.strokeStyle = accentColor + '40';
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 30, width - 60, height - 60);

    // 5. Header Branding
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('ZENITH TRACKER', 70, 95);

    ctx.fillStyle = accentColor;
    ctx.font = '600 24px sans-serif';
    ctx.fillText('DISCIPLINE ARCHITECTURE', 70, 130);

    // Date & Month Badge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(width - 320, 65, 250, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(monthLabel.toUpperCase(), width - 195, 102);
    ctx.textAlign = 'left';

    // 6. User Profile Strip
    const userName = currentUser?.name || 'Zenith Operator';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(userName, 70, format === 'landscape' ? 200 : 230);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.font = '26px sans-serif';
    ctx.fillText(`${monthLabel} Consistency Report`, 70, format === 'landscape' ? 240 : 275);

    // 7. Metric Cards (Streak & Consistency Dial)
    const cardY = format === 'landscape' ? 280 : format === 'square' ? 330 : 360;
    const cardHeight = format === 'landscape' ? 240 : format === 'square' ? 320 : 360;

    // Metric Card 1: Streak Flame
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(70, cardY, (width - 170) / 2, cardHeight, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('🔥 ACTIVE STREAK', 110, cardY + 60);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText(`${streakCount}`, 110, cardY + 160);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '24px sans-serif';
    ctx.fillText('Days of Unbroken Momentum', 110, cardY + 205);

    // Metric Card 2: Consistency Score %
    const card2X = 70 + (width - 170) / 2 + 30;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(card2X, cardY, (width - 170) / 2, cardHeight, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('⚡ CONSISTENCY', card2X + 40, cardY + 60);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 96px sans-serif';
    ctx.fillText(`${consistencyScore}%`, card2X + 40, cardY + 160);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.font = '24px sans-serif';
    ctx.fillText('Monthly Protocol Execution', card2X + 40, cardY + 205);

    // 8. Habit Showcase Section (For Story & Square formats)
    if (format === 'story') {
      const habitStartY = 780;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText('🎯 TOP MASTERED PROTOCOLS', 70, habitStartY);

      topHabits.forEach((h, i) => {
        const itemY = habitStartY + 45 + i * 110;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.beginPath();
        ctx.roundRect(70, itemY, width - 140, 90, 18);
        ctx.fill();

        // Check icon
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(120, itemY + 45, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('✓', 113, itemY + 52);

        // Habit Name & progress
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText(h.name, 165, itemY + 45);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '24px sans-serif';
        ctx.fillText(`${h.count} / ${h.target} Days`, width - 260, itemY + 54);
      });

      // 9. Focus hours badge
      const focusY = 1200;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.beginPath();
      ctx.roundRect(70, focusY, width - 140, 140, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('⏱ DEEP WORK CONQUERED', 110, focusY + 50);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText(`${Math.round((totalFocusMinutes || 120) / 60)} Hours Logged`, 110, focusY + 105);

      // 10. Philosophy Motto
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.font = 'italic 30px serif';
      ctx.textAlign = 'center';
      ctx.fillText('"We do not rise to the level of our goals,', width / 2, 1470);
      ctx.fillText('we fall to the level of our systems."', width / 2, 1515);
      ctx.textAlign = 'left';
    }

    // 11. Footer Branding
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tracked with Zenith Tracker • ais-dev.run.app', width / 2, height - 70);
    ctx.textAlign = 'left';

  }, [isOpen, format, theme, streakCount, consistencyScore, selectedMonth, currentUser, totalFocusMinutes]);

  const handleDownload = () => {
    playHapticClick('thock');
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `zenith-progress-${format}-${selectedMonth}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyImage = async () => {
    playHapticClick('crisp');
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      setIsGenerating(true);
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        } catch {
          // Fallback to data URL or download
          handleDownload();
        } finally {
          setIsGenerating(false);
        }
      });
    } catch {
      handleDownload();
      setIsGenerating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="modal-content bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-2xl w-full max-w-4xl p-6 shadow-2xl relative max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border-hairline)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary-soft)] border border-[var(--accent-primary)]/25 flex items-center justify-center text-[var(--accent-primary)]">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-display font-semibold text-[var(--text-primary)]">Discipline Summary Card</h3>
                <p className="text-xs text-[var(--text-muted)]">Export high-resolution story or post snapshot for social media</p>
              </div>
            </div>
            <button
              onClick={() => { playHapticClick('crisp'); onClose(); }}
              className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-inset)] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Controls Bar */}
          <div className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-[var(--border-hairline)]">
            {/* Format Switcher */}
            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)] mb-2 block">Aspect Ratio</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => { playHapticClick('crisp'); setFormat('story'); }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium border transition-colors ${
                    format === 'story'
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/50 text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Story (9:16)</span>
                </button>
                <button
                  type="button"
                  onClick={() => { playHapticClick('crisp'); setFormat('landscape'); }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium border transition-colors ${
                    format === 'landscape'
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/50 text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                  <span>Post (16:9)</span>
                </button>
                <button
                  type="button"
                  onClick={() => { playHapticClick('crisp'); setFormat('square'); }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium border transition-colors ${
                    format === 'square'
                      ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/50 text-[var(--accent-primary)]'
                      : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Square className="w-4 h-4" />
                  <span>Square (1:1)</span>
                </button>
              </div>
            </div>

            {/* Theme Selector */}
            <div>
              <label className="text-xs font-semibold text-[var(--text-secondary)] mb-2 block">Card Theme</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'obsidian', label: 'Obsidian', color: 'bg-[#141715] border border-white/25' },
                  { id: 'emerald', label: 'Sage', color: 'bg-[#78b896]' },
                  { id: 'sunset', label: 'Amber', color: 'bg-[#e0a958]' },
                  { id: 'quartz', label: 'Paper', color: 'bg-[#f6f4ef] border border-black/20' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => { playHapticClick('crisp'); setTheme(t.id as ShareTheme); }}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-medium border transition-colors ${
                      theme === t.id
                        ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-inset)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${t.color}`} />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Canvas Live Preview Frame */}
          <div className="flex-1 min-h-0 py-4 flex items-center justify-center overflow-auto bg-[var(--bg-inset)] rounded-xl my-3 p-4">
            <canvas
              ref={canvasRef}
              className="rounded-xl shadow-xl border border-[var(--border-hairline)] max-h-[46vh] w-auto object-contain"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Perfect for Instagram Stories, Twitter / X, & LinkedIn</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCopyImage}
                className="flex items-center gap-2 px-4 py-2.5 bg-[var(--bg-inset)] hover:border-[var(--accent-primary)]/40 text-[var(--text-primary)] font-medium text-xs rounded-xl border border-[var(--border-strong)] transition-colors"
              >
                {copied ? <Check className="w-4 h-4 text-[var(--accent-primary)]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Image'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="flex items-center gap-2 px-5 py-2.5 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] font-semibold text-xs rounded-xl transition-colors active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
