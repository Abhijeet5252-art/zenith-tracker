import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sprout, 
  Droplets, 
  Sun, 
  CloudRain, 
  Moon, 
  Sparkles, 
  Heart, 
  Award, 
  Flame, 
  RefreshCw,
  Info,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { playHapticClick } from '../services/soundService';
import { TiltCard } from './motion/TiltCard';

export type WeatherType = 'sunny' | 'rain' | 'golden_hour' | 'twilight';

interface VirtualGardenProps {
  currentStreak: number;
  dailyHabitCompletionPct: number; // 0 to 100%
  totalHabitsCompleted: number;
  isWilted?: boolean;
  highContrast?: boolean;
  onWaterPlant?: () => void;
}

export const VirtualGarden: React.FC<VirtualGardenProps> = ({
  currentStreak = 1,
  dailyHabitCompletionPct = 0,
  totalHabitsCompleted = 0,
  isWilted = false,
  highContrast = false,
  onWaterPlant,
}) => {
  const [weather, setWeather] = useState<WeatherType>('golden_hour');
  const [isWatering, setIsWatering] = useState(false);
  const [waterCountToday, setWaterCountToday] = useState(1);
  const [waterDrops, setWaterDrops] = useState<{ id: number; x: number }[]>([]);

  // Growth Stage calculation based on streak and total habits (1 to 5)
  // Stage 1: Sprout (1-3 days)
  // Stage 2: Sapling (4-7 days)
  // Stage 3: Branched Bonsai (8-14 days)
  // Stage 4: Lush Sakura Flowering (15-29 days)
  // Stage 5: Grand Ancient Zen Tree (30+ days)
  const growthStage = currentStreak >= 30 ? 5 : currentStreak >= 15 ? 4 : currentStreak >= 8 ? 3 : currentStreak >= 4 ? 2 : 1;

  const stageTitles = [
    'Stage 1: Pristine Sprout',
    'Stage 2: Resilient Sapling',
    'Stage 3: Branched Bonsai',
    'Stage 4: Blooming Sakura',
    'Stage 5: Ancient Zen Master'
  ];

  const handleWaterClick = () => {
    playHapticClick('thock');
    setIsWatering(true);
    setWaterCountToday((prev) => prev + 1);

    // Spawn falling water droplet animations
    const newDrops = Array.from({ length: 8 }, (_, i) => ({
      id: Date.now() + i,
      x: 35 + Math.random() * 30, // percent
    }));
    setWaterDrops(newDrops);

    if (onWaterPlant) onWaterPlant();

    setTimeout(() => {
      setIsWatering(false);
      setWaterDrops([]);
    }, 1800);

    if (dailyHabitCompletionPct >= 100) {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#10b981', '#38bdf8', '#f43f5e', '#fbbf24'],
      });
    }
  };

  const isFullBloom = dailyHabitCompletionPct >= 100;
  const isHealthy = !isWilted;

  // Background gradient per weather
  const weatherGradients: Record<WeatherType, string> = {
    sunny: 'from-sky-950/70 via-blue-900/40 to-emerald-950/50',
    rain: 'from-slate-950/80 via-slate-900/60 to-cyan-950/50',
    golden_hour: 'from-amber-950/60 via-slate-900/70 to-orange-950/40',
    twilight: 'from-indigo-950/80 via-purple-950/50 to-slate-950/80',
  };

  return (
    <TiltCard
      tiltIntensity={4}
      glowBorder={true}
      glowColor="emerald"
      highContrast={highContrast}
      className="w-full relative overflow-hidden"
    >
      <div className={`p-6 bg-gradient-to-b ${weatherGradients[weather]} border border-emerald-500/20 rounded-2xl relative`}>
        {/* Weather ambience ambient effects */}
        {weather === 'sunny' && (
          <div className="absolute top-3 right-6 w-24 h-24 bg-amber-400/15 rounded-full blur-2xl pointer-events-none" />
        )}
        {weather === 'golden_hour' && (
          <div className="absolute top-2 right-4 w-32 h-32 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />
        )}
        {weather === 'twilight' && (
          <div className="absolute top-3 right-6 w-20 h-20 bg-purple-400/15 rounded-full blur-2xl pointer-events-none" />
        )}

        {/* Header bar: Title, Level & Weather switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4 z-10 relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-100">Discipline Bonsai Sanctuary</h3>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                  {stageTitles[growthStage - 1]}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Grows with daily streaks • Nurtured by habit execution
              </p>
            </div>
          </div>

          {/* Weather Toggle Selector */}
          <div className="flex items-center gap-1 bg-slate-900/60 p-1 rounded-xl border border-slate-700/50 backdrop-blur-sm">
            <button
              id="weather-sunny-btn"
              type="button"
              title="Sunny Horizon"
              onClick={() => { playHapticClick('crisp'); setWeather('sunny'); }}
              className={`p-1.5 rounded-lg transition-colors ${weather === 'sunny' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Sun className="w-4 h-4" />
            </button>
            <button
              id="weather-golden-btn"
              type="button"
              title="Golden Hour Glow"
              onClick={() => { playHapticClick('crisp'); setWeather('golden_hour'); }}
              className={`p-1.5 rounded-lg transition-colors ${weather === 'golden_hour' ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Sparkles className="w-4 h-4" />
            </button>
            <button
              id="weather-rain-btn"
              type="button"
              title="Rain Meditation"
              onClick={() => { playHapticClick('crisp'); setWeather('rain'); }}
              className={`p-1.5 rounded-lg transition-colors ${weather === 'rain' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <CloudRain className="w-4 h-4" />
            </button>
            <button
              id="weather-twilight-btn"
              type="button"
              title="Zen Twilight"
              onClick={() => { playHapticClick('crisp'); setWeather('twilight'); }}
              className={`p-1.5 rounded-lg transition-colors ${weather === 'twilight' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'text-slate-400 hover:text-slate-200'}`}
            >
              <Moon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Stage: Isometric Bonsai SVG Display */}
        <div className="relative w-full h-64 sm:h-72 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-center overflow-hidden">
          {/* Falling weather particles */}
          {weather === 'rain' && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {Array.from({ length: 18 }).map((_, i) => (
                <div
                  key={i}
                  className="absolute w-0.5 bg-cyan-400/40 rounded-full animate-fall"
                  style={{
                    left: `${(i * 5.8) % 100}%`,
                    top: `-20px`,
                    height: `${16 + (i % 8) * 3}px`,
                    animationDuration: `${0.8 + (i % 5) * 0.15}s`,
                    animationDelay: `${(i * 0.12)}s`,
                    animationIterationCount: 'infinite',
                  }}
                />
              ))}
            </div>
          )}

          {/* Interactive Water Droplet Sprays */}
          {waterDrops.map((drop) => (
            <motion.div
              key={drop.id}
              initial={{ y: -40, opacity: 0.9, scale: 0.8 }}
              animate={{ y: 160, opacity: 0, scale: 1.4 }}
              transition={{ duration: 1.2, ease: 'easeIn' }}
              className="absolute z-30 pointer-events-none"
              style={{ left: `${drop.x}%` }}
            >
              <div className="w-3 h-4 bg-cyan-400 rounded-full shadow-[0_0_10px_#38bdf8]" />
            </motion.div>
          ))}

          {/* Golden Aura Ring for 100% Habit Execution or Stage 5 */}
          {(isFullBloom || growthStage === 5) && (
            <motion.div
              animate={{ rotate: 360, scale: [1, 1.05, 1] }}
              transition={{ rotate: { duration: 30, repeat: Infinity, ease: 'linear' }, scale: { duration: 4, repeat: Infinity, ease: 'easeInOut' } }}
              className="absolute w-52 h-52 rounded-full border border-amber-400/20 bg-gradient-to-tr from-amber-500/5 to-emerald-500/10 pointer-events-none"
            />
          )}

          {/* Isometric Plant / Bonsai SVG Renderer */}
          <svg className="w-64 h-64 sm:w-72 sm:h-72 z-10" viewBox="0 0 300 300" fill="none">
            {/* Ceramic Bonsai Pot */}
            <ellipse cx="150" cy="245" rx="72" ry="14" fill="#0f172a" stroke="#334155" strokeWidth="2" />
            <path
              d="M 85 242 C 85 260, 215 260, 215 242 L 205 270 C 205 276, 95 276, 95 270 Z"
              fill="url(#potGradient)"
              stroke="#475569"
              strokeWidth="2"
            />
            {/* Pot Legs */}
            <rect x="105" y="270" width="12" height="6" rx="2" fill="#1e293b" />
            <rect x="183" y="270" width="12" height="6" rx="2" fill="#1e293b" />
            {/* Rich Earth / Soil */}
            <ellipse cx="150" cy="244" rx="64" ry="10" fill="#2d1c13" stroke="#451a03" strokeWidth="1" />
            {/* Zen Moss on soil */}
            <circle cx="125" cy="243" r="6" fill="#15803d" opacity="0.8" />
            <circle cx="170" cy="244" r="8" fill="#166534" opacity="0.8" />
            <circle cx="145" cy="242" r="5" fill="#22c55e" opacity="0.6" />

            {/* STAGE 1: Sprout */}
            {growthStage === 1 && (
              <g className={isWilted ? 'opacity-50 grayscale' : ''}>
                <path d="M 150 244 Q 150 210, 150 190" stroke="#16a34a" strokeWidth="5" strokeLinecap="round" />
                <path d="M 150 190 C 130 180, 125 160, 150 170 C 175 160, 170 180, 150 190" fill="#22c55e" />
                <path d="M 150 190 Q 150 170, 150 165" stroke="#4ade80" strokeWidth="1.5" />
              </g>
            )}

            {/* STAGE 2: Resilient Sapling */}
            {growthStage === 2 && (
              <g className={isWilted ? 'opacity-50 grayscale' : ''}>
                <path d="M 150 244 Q 148 215, 142 185 Q 138 160, 145 145" stroke="#78350f" strokeWidth="7" strokeLinecap="round" />
                {/* Left Branch */}
                <path d="M 144 195 Q 120 185, 110 175" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
                <ellipse cx="106" cy="172" rx="16" ry="10" fill="#16a34a" />
                {/* Right Branch */}
                <path d="M 141 170 Q 170 160, 185 150" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
                <ellipse cx="188" cy="148" rx="18" ry="12" fill="#22c55e" />
                {/* Top Canopy */}
                <ellipse cx="145" cy="140" rx="22" ry="14" fill="#15803d" />
              </g>
            )}

            {/* STAGE 3, 4, 5: Mature Bonsai Trunk with Twisted Grace */}
            {growthStage >= 3 && (
              <g className={isWilted ? 'opacity-50 grayscale' : ''}>
                {/* Main S-Curve Trunk */}
                <path
                  d="M 150 244 C 145 220, 130 195, 138 170 C 145 145, 130 120, 142 95"
                  stroke="url(#woodGradient)"
                  strokeWidth={growthStage === 5 ? 12 : 9}
                  strokeLinecap="round"
                />
                {/* Left Major Branch */}
                <path
                  d="M 134 185 C 115 175, 95 170, 80 155"
                  stroke="#78350f"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                {/* Right Major Branch */}
                <path
                  d="M 136 150 C 160 140, 185 138, 215 125"
                  stroke="#78350f"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                {/* Upper Branch */}
                <path
                  d="M 137 115 C 115 105, 100 95, 90 85"
                  stroke="#78350f"
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* Lush Foliage Clouds (Tiered Zen Pads) */}
                {/* Left Foliage */}
                <ellipse cx="78" cy="150" rx="28" ry="16" fill="#15803d" />
                <ellipse cx="82" cy="146" rx="22" ry="12" fill="#16a34a" />
                <ellipse cx="85" cy="142" rx="16" ry="8" fill="#22c55e" opacity="0.9" />

                {/* Right Foliage */}
                <ellipse cx="218" cy="120" rx="34" ry="18" fill="#15803d" />
                <ellipse cx="220" cy="115" rx="26" ry="13" fill="#16a34a" />
                <ellipse cx="224" cy="110" rx="18" ry="9" fill="#22c55e" opacity="0.9" />

                {/* Top Main Canopy */}
                <ellipse cx="145" cy="90" rx="42" ry="24" fill="#15803d" />
                <ellipse cx="148" cy="84" rx="34" ry="18" fill="#16a34a" />
                <ellipse cx="152" cy="78" rx="24" ry="12" fill="#22c55e" opacity="0.9" />

                {/* Left Top Tier */}
                <ellipse cx="90" cy="80" rx="22" ry="12" fill="#16a34a" />
                <ellipse cx="92" cy="76" rx="15" ry="8" fill="#4ade80" opacity="0.8" />
              </g>
            )}

            {/* STAGE 4 & 5: Blooming Sakura Flowers & Golden Fruit */}
            {growthStage >= 4 && !isWilted && (
              <g>
                {/* Pink Sakura Blossoms */}
                {[
                  { cx: 75, cy: 142 },
                  { cx: 90, cy: 148 },
                  { cx: 210, cy: 112 },
                  { cx: 230, cy: 118 },
                  { cx: 135, cy: 75 },
                  { cx: 160, cy: 72 },
                  { cx: 150, cy: 92 },
                  { cx: 88, cy: 75 },
                  { cx: 225, cy: 130 },
                ].map((pos, idx) => (
                  <g key={idx} className="animate-pulse" style={{ animationDuration: `${2 + (idx % 3)}s` }}>
                    <circle cx={pos.cx} cy={pos.cy} r="4.5" fill="#fda4af" />
                    <circle cx={pos.cx} cy={pos.cy} r="2" fill="#f43f5e" />
                    <circle cx={pos.cx + 2} cy={pos.cy - 2} r="1" fill="#fff" />
                  </g>
                ))}
              </g>
            )}

            {/* STAGE 5: Ancient Zen Master Extras (Stone Lantern, Floating Spirit Orbs) */}
            {growthStage === 5 && (
              <g>
                {/* Stone Lantern on soil */}
                <rect x="186" y="222" width="10" height="20" rx="1" fill="#475569" stroke="#64748b" strokeWidth="1" />
                <polygon points="183,222 199,222 191,215" fill="#334155" />
                {/* Lantern Warm Light Glow */}
                <circle cx="191" cy="228" r="3" fill="#fbbf24" className="animate-ping" style={{ animationDuration: '3s' }} />
                <circle cx="191" cy="228" r="2.5" fill="#fef08a" />
              </g>
            )}

            {/* Animated Butterfly when 100% habit goal met */}
            {isFullBloom && (
              <motion.g
                animate={{
                  x: [0, 40, 20, -30, 0],
                  y: [0, -30, -50, -20, 0],
                }}
                transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
              >
                <path d="M 120 120 Q 110 110, 115 100 Q 125 110, 120 120" fill="#38bdf8" />
                <path d="M 120 120 Q 130 110, 125 100 Q 115 110, 120 120" fill="#38bdf8" />
                <circle cx="120" cy="120" r="1.5" fill="#0f172a" />
              </motion.g>
            )}

            {/* Gradients */}
            <defs>
              <linearGradient id="potGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="50%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="woodGradient" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#451a03" />
                <stop offset="60%" stopColor="#78350f" />
                <stop offset="100%" stopColor="#92400e" />
              </linearGradient>
            </defs>
          </svg>

          {/* Wilt Alert Warning Nudge if 3+ days missed */}
          {isWilted && (
            <div className="absolute inset-x-4 bottom-4 p-3 bg-rose-950/80 border border-rose-500/40 rounded-xl backdrop-blur-md flex items-center justify-between text-xs text-rose-200 z-20">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Plant is wilting due to 3 missed habits. Complete today's habits to revive!</span>
              </div>
              <button
                type="button"
                onClick={handleWaterClick}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white font-medium rounded-lg shrink-0 transition-colors"
              >
                Revive
              </button>
            </div>
          )}
        </div>

        {/* Action & Stats Footer */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-800/80">
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Flame className="w-4 h-4 text-amber-400" />
              <span><strong>{currentStreak}</strong> Day Streak</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span><strong>{dailyHabitCompletionPct}%</strong> Today's Goal</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-slate-400">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Stage {growthStage}/5</span>
            </div>
          </div>

          {/* Water Plant Button */}
          <button
            id="water-garden-btn"
            type="button"
            onClick={handleWaterClick}
            disabled={isWatering}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-cyan-950/40 transition-all active:scale-95 disabled:opacity-50"
          >
            <Droplets className={`w-4 h-4 ${isWatering ? 'animate-bounce text-cyan-200' : ''}`} />
            <span>{isWatering ? 'Watering...' : `Nurture Tree (${waterCountToday}x)`}</span>
          </button>
        </div>
      </div>
    </TiltCard>
  );
};
