export const Colors = {
  // Primary Obsidian Dark Theme Palette (1:1 port of Color.kt)
  obsidianBackground: '#131419',
  obsidianSurface: '#1E2028',
  obsidianSurfaceVariant: '#262934',
  obsidianOutline: '#343846',
  obsidianOutlineVariant: '#282B36',
  obsidianNavDock: '#1A1C24',

  // Signature Solar Gold Accents
  solarGold: '#FFD22E',
  solarGoldSoft: '#F5C419',
  solarGoldDarkInk: '#14151B',
  solarGoldSubInk: '#3E3510',

  // Active Prayer Card Tint
  activePrayerSurface: '#25241D',

  // Text & Iconography
  inkPrimary: '#F6F7FB',
  inkSecondary: '#969CAC',
  inkTertiary: '#6B7182',

  // Subtle Compass & Status Tints
  compassCyanTint: '#4CC9F0',
  alertCoral: '#FF6B6B',
  kaabaFill: '#101116',
} as const;

/**
 * Converts a 6-digit hex color (e.g. `#FFD22E`) to `rgba(r, g, b, alpha)`
 * so all translucent tints derive from `Colors.*` as a single source of truth.
 */
export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export type DayPhase = 'FAJR' | 'DUHA' | 'DHUHR' | 'ASR' | 'MAGHRIB' | 'ISHA';

export type DayPhasePalette = {
  readonly arcStart: string;
  readonly arcMid: string;
  readonly arcEnd: string;
  readonly orbCore: string;
  readonly orbGlow: string;
  readonly skyGlowTop: string;
  readonly badgeTint: string;
};

export const DayPhasePalettes: Record<DayPhase, DayPhasePalette> = {
  FAJR: {
    arcStart: '#4C5FD5',
    arcMid: '#8A74F9',
    arcEnd: '#F4A29E',
    orbCore: '#FFD6B0',
    orbGlow: '#9B84FF',
    skyGlowTop: '#323966',
    badgeTint: '#9FA8FF',
  },
  DUHA: {
    arcStart: '#56CCF2',
    arcMid: '#9BE1FF',
    arcEnd: '#FFD86F',
    orbCore: '#FFE57F',
    orbGlow: '#70D6FF',
    skyGlowTop: '#213C52',
    badgeTint: '#7AD7F0',
  },
  DHUHR: {
    arcStart: '#FFB703',
    arcMid: '#FFD22E',
    arcEnd: '#FFEA7A',
    orbCore: '#FFF3B0',
    orbGlow: '#FFD22E',
    skyGlowTop: '#473A18',
    badgeTint: '#FFD22E',
  },
  ASR: {
    arcStart: '#F4A261',
    arcMid: '#FFB84D',
    arcEnd: '#E76F51',
    orbCore: '#FFD27D',
    orbGlow: '#F4A261',
    skyGlowTop: '#4A2E1B',
    badgeTint: '#FFB36B',
  },
  MAGHRIB: {
    arcStart: '#FF7B54',
    arcMid: '#E84A7F',
    arcEnd: '#6B3FA0',
    orbCore: '#FF9E7D',
    orbGlow: '#FF6B57',
    skyGlowTop: '#472033',
    badgeTint: '#FF8668',
  },
  ISHA: {
    arcStart: '#2E3B78',
    arcMid: '#5B6BC0',
    arcEnd: '#8C9EFF',
    orbCore: '#E4EAFF',
    orbGlow: '#6E82E5',
    skyGlowTop: '#1F264A',
    badgeTint: '#9EB0FF',
  },
};
