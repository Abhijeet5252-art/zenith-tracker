import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Copy, 
  Check, 
  Download, 
  Code, 
  Sparkles, 
  Flame, 
  ShieldCheck, 
  Layers, 
  Palette, 
  ExternalLink,
  Github
} from 'lucide-react';
import { UserProfile } from '../types';
import { 
  BadgeTheme, 
  BadgeVariant, 
  generateBadgeSvg, 
  svgToDataUri, 
  downloadSvgFile 
} from '../lib/badgeGenerator';
import { playHapticClick } from '../services/soundService';

interface EmbedBadgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: UserProfile | null;
  monthlyConsistency?: number;
  totalFocusMinutes?: number;
}

export const EmbedBadgeModal: React.FC<EmbedBadgeModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  monthlyConsistency = 88,
  totalFocusMinutes = 180,
}) => {
  const [theme, setTheme] = useState<BadgeTheme>('dark');
  const [variant, setVariant] = useState<BadgeVariant>('full');
  const [copiedType, setCopiedType] = useState<'md' | 'html' | 'svg' | null>(null);

  // Fallback demo user if not logged in
  const activeUser: UserProfile = useMemo(() => {
    if (currentUser) return currentUser;
    return {
      id: 'guest',
      name: 'Zenith Operator',
      email: 'operator@zenith.app',
      tier: 'Discipline Elite',
      currentStreak: 14,
      totalFocusMinutes: totalFocusMinutes || 240,
      joinedDate: '2026-01-01',
      xp: 1450,
      level: 7,
      rank: 'Monk Mode',
      streakFreezes: 1,
      streakFreezesUsed: 0,
    };
  }, [currentUser, totalFocusMinutes]);

  const svgContent = useMemo(() => {
    return generateBadgeSvg({
      user: activeUser,
      theme,
      variant,
      monthlyConsistency,
      totalFocusHours: ((activeUser.totalFocusMinutes || 0) / 60).toFixed(1),
    });
  }, [activeUser, theme, variant, monthlyConsistency]);

  const dataUri = useMemo(() => svgToDataUri(svgContent), [svgContent]);

  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://zenithtracker.app';
  const profileUrl = `${appUrl}/#u/${encodeURIComponent(activeUser.id)}`;

  const markdownSnippet = `[![Zenith Discipline Protocol](${dataUri})](${profileUrl})`;
  const htmlSnippet = `<a href="${profileUrl}" target="_blank" rel="noopener noreferrer">\n  <img src="${dataUri}" alt="${activeUser.name} Zenith Protocol" />\n</a>`;

  const handleCopy = (text: string, type: 'md' | 'html' | 'svg') => {
    playHapticClick('crisp');
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const handleDownloadSvg = () => {
    playHapticClick('crisp');
    const safeName = (activeUser.name || 'zenith_warrior').toLowerCase().replace(/\s+/g, '_');
    downloadSvgFile(svgContent, `zenith_badge_${safeName}_${variant}.svg`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        id="embed-badge-modal"
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 text-white flex items-center justify-center shadow-md">
              <Github className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  GitHub & Notion Embed Badges
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 uppercase tracking-wider">
                  Live Dynamic SVG
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Embed your live discipline rank, active streak, and consistency rating into your GitHub Profile README.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Controls: Theme & Variant selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Theme Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-cyan-500" />
                Badge Aesthetic Theme
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { id: 'dark', label: 'Dark Slate', border: 'border-cyan-500', bg: 'bg-slate-950' },
                    { id: 'emerald', label: 'Emerald', border: 'border-emerald-500', bg: 'bg-emerald-950' },
                    { id: 'slate', label: 'Minimal', border: 'border-indigo-500', bg: 'bg-slate-800' },
                    { id: 'sunset', label: 'Sunset', border: 'border-pink-500', bg: 'bg-fuchsia-950' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      playHapticClick('crisp');
                      setTheme(t.id);
                    }}
                    className={`py-2 px-1 text-center rounded-xl text-xs font-bold transition-all border ${
                      theme === t.id
                        ? `${t.border} ring-2 ring-cyan-500/20 text-white ${t.bg}`
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Variant Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                Badge Layout Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'full', label: 'Scorecard (450×180)' },
                    { id: 'compact', label: 'Compact Row (380×64)' },
                    { id: 'streak_pill', label: 'Streak Pill (240×48)' },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => {
                      playHapticClick('crisp');
                      setVariant(v.id);
                    }}
                    className={`py-2 px-1 text-center rounded-xl text-xs font-bold transition-all border ${
                      variant === v.id
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live SVG Preview Card */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Live SVG Preview
              </span>
              <span className="text-[11px] text-slate-400">
                Resolution independent vector graphic
              </span>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/60 dark:bg-slate-950 border border-slate-800 flex items-center justify-center shadow-inner overflow-x-auto min-h-[140px]">
              <div
                className="transition-transform duration-200 hover:scale-[1.02] shrink-0"
                dangerouslySetInnerHTML={{ __html: svgContent }}
              />
            </div>
          </div>

          {/* Embed Code Snippets */}
          <div className="space-y-4">
            {/* Markdown for GitHub */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-cyan-500" />
                  GitHub README Markdown
                </label>
                <button
                  onClick={() => handleCopy(markdownSnippet, 'md')}
                  className="flex items-center gap-1 text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline"
                >
                  {copiedType === 'md' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedType === 'md' ? 'Copied Markdown!' : 'Copy Markdown'}
                </button>
              </div>
              <div className="relative">
                <pre className="p-3 text-xs font-mono rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300 overflow-x-auto max-h-20 whitespace-pre-wrap break-all">
                  {markdownSnippet}
                </pre>
              </div>
            </div>

            {/* HTML Embed Tag */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-indigo-500" />
                  HTML / Website Embed
                </label>
                <button
                  onClick={() => handleCopy(htmlSnippet, 'html')}
                  className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {copiedType === 'html' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedType === 'html' ? 'Copied HTML!' : 'Copy HTML'}
                </button>
              </div>
              <div className="relative">
                <pre className="p-3 text-xs font-mono rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300 overflow-x-auto max-h-20 whitespace-pre-wrap break-all">
                  {htmlSnippet}
                </pre>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleCopy(svgContent, 'svg')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-all shadow-sm"
            >
              {copiedType === 'svg' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              {copiedType === 'svg' ? 'Copied SVG XML!' : 'Copy Raw SVG'}
            </button>

            <button
              onClick={handleDownloadSvg}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-all shadow-sm"
            >
              <Download className="w-4 h-4 text-cyan-500" />
              Download .SVG File
            </button>
          </div>

          <button
            onClick={() => handleCopy(markdownSnippet, 'md')}
            className="flex items-center gap-2 px-6 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white hover:brightness-110 shadow-md transition-all"
          >
            {copiedType === 'md' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copiedType === 'md' ? 'Copied to Clipboard!' : '1-Click Copy GitHub Markdown'}
          </button>
        </div>
      </div>
    </div>
  );
};
