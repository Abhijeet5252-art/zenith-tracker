import { UserProfile, DisciplineRank } from '../types';

export type BadgeTheme = 'dark' | 'emerald' | 'slate' | 'sunset';
export type BadgeVariant = 'full' | 'compact' | 'streak_pill';

export interface BadgeOptions {
  user: UserProfile;
  theme?: BadgeTheme;
  variant?: BadgeVariant;
  monthlyConsistency?: number; // 0-100
  totalFocusHours?: string | number;
  showRank?: boolean;
  showStreak?: boolean;
  showRate?: boolean;
}

const THEME_CONFIGS: Record<
  BadgeTheme,
  {
    bgStart: string;
    bgEnd: string;
    border: string;
    textPrimary: string;
    textSecondary: string;
    accent: string;
    accentGlow: string;
    flameColor: string;
    cardSubBg: string;
  }
> = {
  dark: {
    bgStart: '#090d16',
    bgEnd: '#030712',
    border: '#1e293b',
    textPrimary: '#f8fafc',
    textSecondary: '#94a3b8',
    accent: '#06b6d4',
    accentGlow: 'rgba(6, 182, 212, 0.25)',
    flameColor: '#f97316',
    cardSubBg: '#0f172a',
  },
  emerald: {
    bgStart: '#022c22',
    bgEnd: '#064e3b',
    border: '#059669',
    textPrimary: '#ecfdf5',
    textSecondary: '#a7f3d0',
    accent: '#10b981',
    accentGlow: 'rgba(16, 185, 129, 0.3)',
    flameColor: '#fbbf24',
    cardSubBg: '#022119',
  },
  slate: {
    bgStart: '#1e293b',
    bgEnd: '#0f172a',
    border: '#334155',
    textPrimary: '#ffffff',
    textSecondary: '#cbd5e1',
    accent: '#818cf8',
    accentGlow: 'rgba(129, 140, 248, 0.25)',
    flameColor: '#f59e0b',
    cardSubBg: '#182234',
  },
  sunset: {
    bgStart: '#1f1322',
    bgEnd: '#3b1235',
    border: '#701a75',
    textPrimary: '#fdf4ff',
    textSecondary: '#f0abfc',
    accent: '#ec4899',
    accentGlow: 'rgba(236, 72, 153, 0.25)',
    flameColor: '#fb923c',
    cardSubBg: '#2a1127',
  },
};

/**
 * Generate standalone SVG XML string for embeddable badges
 */
export function generateBadgeSvg(options: BadgeOptions): string {
  const {
    user,
    theme = 'dark',
    variant = 'full',
    monthlyConsistency = 88,
    totalFocusHours = ((user.totalFocusMinutes || 0) / 60).toFixed(1),
  } = options;

  const t = THEME_CONFIGS[theme] || THEME_CONFIGS.dark;
  const rank = (user.rank || 'Monk Mode').toUpperCase();
  const streak = user.currentStreak || 1;
  const level = user.level || 1;
  const name = user.name || 'Discipline Warrior';

  if (variant === 'streak_pill') {
    // Ultra-clean 240x48 Streak Pill Badge
    return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="48" viewBox="0 0 240 48" fill="none">
  <defs>
    <linearGradient id="pillGrad" x1="0" y1="0" x2="240" y2="48" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgStart}"/>
      <stop offset="100%" stop-color="${t.bgEnd}"/>
    </linearGradient>
  </defs>
  <rect width="240" height="48" rx="24" fill="url(#pillGrad)" stroke="${t.border}" stroke-width="1.5"/>
  <text x="24" y="29" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="700" fill="${t.flameColor}">🔥 ${streak} DAYS</text>
  <line x1="108" y1="14" x2="108" y2="34" stroke="${t.border}" stroke-width="1.5" stroke-linecap="round"/>
  <text x="120" y="29" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="700" fill="${t.accent}">${monthlyConsistency}% DISCIPLINE</text>
</svg>`;
  }

  if (variant === 'compact') {
    // 380x64 Compact Row Badge
    return `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="64" viewBox="0 0 380 64" fill="none">
  <defs>
    <linearGradient id="compGrad" x1="0" y1="0" x2="380" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgStart}"/>
      <stop offset="100%" stop-color="${t.bgEnd}"/>
    </linearGradient>
  </defs>
  <rect width="380" height="64" rx="16" fill="url(#compGrad)" stroke="${t.border}" stroke-width="1.5"/>
  <circle cx="34" cy="32" r="16" fill="${t.cardSubBg}" stroke="${t.accent}" stroke-width="1.5"/>
  <text x="34" y="37" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="900" fill="${t.accent}" text-anchor="middle">Z</text>
  
  <text x="62" y="27" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="13" font-weight="800" fill="${t.textPrimary}">${name}</text>
  <text x="62" y="44" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="700" fill="${t.accent}" letter-spacing="1">LVL ${level} • ${rank}</text>
  
  <rect x="235" y="16" width="62" height="32" rx="8" fill="${t.cardSubBg}" stroke="${t.border}" stroke-width="1"/>
  <text x="266" y="36" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="11" font-weight="700" fill="${t.flameColor}" text-anchor="middle">🔥 ${streak}d</text>
  
  <rect x="305" y="16" width="62" height="32" rx="8" fill="${t.cardSubBg}" stroke="${t.border}" stroke-width="1"/>
  <text x="336" y="36" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="11" font-weight="700" fill="${t.accent}" text-anchor="middle">${monthlyConsistency}%</text>
</svg>`;
  }

  // Full Scorecard Badge (450x180)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="450" height="180" viewBox="0 0 450 180" fill="none">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="450" y2="180" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${t.bgStart}"/>
      <stop offset="100%" stop-color="${t.bgEnd}"/>
    </linearGradient>
    <filter id="glow" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="6" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>

  <!-- Background Card -->
  <rect width="450" height="180" rx="20" fill="url(#bgGrad)" stroke="${t.border}" stroke-width="1.5"/>

  <!-- Top Decorative Bar -->
  <rect x="20" y="16" width="410" height="3" rx="1.5" fill="${t.accent}" fill-opacity="0.3"/>

  <!-- Header / Profile Row -->
  <circle cx="44" cy="48" r="18" fill="${t.cardSubBg}" stroke="${t.accent}" stroke-width="1.5"/>
  <text x="44" y="54" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16" font-weight="900" fill="${t.accent}" text-anchor="middle">⚡</text>

  <text x="74" y="44" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="15" font-weight="800" fill="${t.textPrimary}">${name}</text>
  <text x="74" y="60" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="11" font-weight="700" fill="${t.accent}" letter-spacing="1.2">ZENITH LEVEL ${level} PROTOCOL</text>

  <!-- Rank Chip -->
  <rect x="300" y="32" width="130" height="28" rx="14" fill="${t.cardSubBg}" stroke="${t.accent}" stroke-width="1.2"/>
  <text x="365" y="50" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="800" fill="${t.textPrimary}" text-anchor="middle" letter-spacing="0.8">🛡️ ${rank}</text>

  <!-- Metrics Grid (3 Boxes) -->
  <!-- Box 1: Active Streak -->
  <rect x="20" y="82" width="126" height="78" rx="14" fill="${t.cardSubBg}" stroke="${t.border}" stroke-width="1"/>
  <text x="34" y="104" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="700" fill="${t.textSecondary}" letter-spacing="0.5">CURRENT STREAK</text>
  <text x="34" y="136" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="900" fill="${t.flameColor}">🔥 ${streak} <tspan font-size="12" font-weight="700" fill="${t.textSecondary}">Days</tspan></text>

  <!-- Box 2: Monthly Consistency -->
  <rect x="162" y="82" width="126" height="78" rx="14" fill="${t.cardSubBg}" stroke="${t.border}" stroke-width="1"/>
  <text x="176" y="104" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="700" fill="${t.textSecondary}" letter-spacing="0.5">CONSISTENCY</text>
  <text x="176" y="136" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="900" fill="${t.accent}">${monthlyConsistency}%</text>

  <!-- Box 3: Total Deep Work -->
  <rect x="304" y="82" width="126" height="78" rx="14" fill="${t.cardSubBg}" stroke="${t.border}" stroke-width="1"/>
  <text x="318" y="104" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="700" fill="${t.textSecondary}" letter-spacing="0.5">FOCUS SPRINT</text>
  <text x="318" y="136" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="22" font-weight="900" fill="${t.textPrimary}">${totalFocusHours} <tspan font-size="12" font-weight="700" fill="${t.textSecondary}">Hrs</tspan></text>
</svg>`;
}

/**
 * Convert raw SVG to base64 Data URI for Markdown/HTML embeds
 */
export function svgToDataUri(svg: string): string {
  const encoded = encodeURIComponent(svg)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22');
  return `data:image/svg+xml;utf8,${encoded}`;
}

export function downloadSvgFile(svgContent: string, fileName = 'zenith_badge.svg'): void {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
