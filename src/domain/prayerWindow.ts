import type { DayPhase } from '../theme/colors';

export type PrayerTimeRecord = {
  readonly dateStr: string; // DD-MM-YYYY
  readonly dateReadable: string;
  readonly dayOfWeek: string;
  readonly hijriDateStr: string;
  readonly fajr: string;
  readonly sunrise: string;
  readonly dhuhr: string;
  readonly asr: string;
  readonly maghrib: string;
  readonly isha: string;
  readonly timestamp: number; // Epoch seconds
  readonly city: string;
  readonly country: string;
  readonly methodId: number;
};

export type CalculationMethodOption = {
  readonly id: number;
  readonly name: string;
};

export const CALCULATION_METHODS: readonly CalculationMethodOption[] = [
  { id: 99, name: 'Islamic Finder (India / Mumbai)' },
  { id: 1, name: 'Univ. of Islamic Sciences, Karachi' },
  { id: 2, name: 'Islamic Society of North America' },
  { id: 3, name: 'Muslim World League' },
  { id: 4, name: 'Umm Al-Qura University, Makkah' },
  { id: 5, name: 'Egyptian General Authority' },
];

export type SunArcMarker = {
  readonly label: string;
  readonly position: number;
  readonly isPassed: boolean;
  readonly isCurrent: boolean;
};

export type SunArcState = {
  readonly sunProgress: number;
  readonly phase: DayPhase;
  readonly markers: readonly SunArcMarker[];
};

export type CurrentPrayerInfo = {
  readonly name: string;
  readonly highlightedRowName: string | null;
  readonly isBetweenPrayers: boolean;
  readonly startTimeStr: string;
  readonly endTimeStr: string;
  readonly formattedRemaining: string;
  readonly progressFraction: number;
};

export function cleanTime(timeString: string): string {
  return timeString.split(' ')[0].trim();
}

export function formatStartTime12Hour(time24h: string): string {
  const parts = time24h.trim().split(':');
  if (parts.length !== 2) return time24h;
  const hour24 = Number.parseInt(parts[0], 10);
  const minute = Number.parseInt(parts[1], 10);
  if (Number.isNaN(hour24) || Number.isNaN(minute)) return time24h;
  const amPm = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
  return `${hour12}:${String(minute).padStart(2, '0')} ${amPm}`;
}

export function formatDateStr(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export function formatDateIsoKey(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function parseTimeOnDate(baseDate: Date, time24h: string, dayOffset = 0): Date {
  const cleaned = cleanTime(time24h);
  const parts = cleaned.split(':');
  const hour = parts.length === 2 ? Number.parseInt(parts[0], 10) || 0 : 0;
  const minute = parts.length === 2 ? Number.parseInt(parts[1], 10) || 0 : 0;
  const result = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + dayOffset, hour, minute, 0, 0);
  return result;
}

function formatDuration(diffMillis: number): string {
  if (diffMillis <= 0) return '0s';
  const totalSeconds = Math.floor(diffMillis / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function computeCurrentPrayerAndSunArc(
  today: PrayerTimeRecord,
  yesterday: PrayerTimeRecord | null,
  tomorrow: PrayerTimeRecord | null,
  nowDate: Date = new Date(),
): { currentPrayer: CurrentPrayerInfo; sunArcState: SunArcState } {
  const nowMillis = nowDate.getTime();

  const fajrCal = parseTimeOnDate(nowDate, today.fajr, 0);
  const sunriseCal = parseTimeOnDate(nowDate, today.sunrise, 0);
  const dhuhrCal = parseTimeOnDate(nowDate, today.dhuhr, 0);
  const asrCal = parseTimeOnDate(nowDate, today.asr, 0);
  const maghribCal = parseTimeOnDate(nowDate, today.maghrib, 0);
  const ishaCal = parseTimeOnDate(nowDate, today.isha, 0);

  const tomorrowFajrCal = tomorrow
    ? parseTimeOnDate(nowDate, tomorrow.fajr, 1)
    : parseTimeOnDate(nowDate, today.fajr, 1);

  const yesterdayIshaCal = yesterday
    ? parseTimeOnDate(nowDate, yesterday.isha, -1)
    : parseTimeOnDate(nowDate, today.isha, -1);

  const fajrMs = fajrCal.getTime();
  const sunriseMs = sunriseCal.getTime();
  const dhuhrMs = dhuhrCal.getTime();
  const asrMs = asrCal.getTime();
  const maghribMs = maghribCal.getTime();
  const ishaMs = ishaCal.getTime();
  const tomorrowFajrMs = tomorrowFajrCal.getTime();
  const yesterdayIshaMs = yesterdayIshaCal.getTime();

  let currentName: string;
  let highlightedRowName: string | null;
  let isBetweenPrayers: boolean;
  let windowStart: number;
  let windowEnd: number;
  let startTimeStr: string;
  let endTimeStr: string;
  let phase: DayPhase;
  let sunProgress: number;

  if (nowMillis < fajrMs) {
    currentName = 'Isha';
    highlightedRowName = 'Isha';
    isBetweenPrayers = false;
    windowStart = yesterdayIshaMs;
    windowEnd = fajrMs;
    startTimeStr = yesterday ? formatStartTime12Hour(cleanTime(yesterday.isha)) : formatStartTime12Hour(cleanTime(today.isha));
    endTimeStr = formatStartTime12Hour(cleanTime(today.fajr));
    phase = 'ISHA';
    const raw = (nowMillis - yesterdayIshaMs) / Math.max(1, fajrMs - yesterdayIshaMs);
    sunProgress = 0.8 + clamp01(raw) * 0.2;
  } else if (nowMillis < sunriseMs) {
    currentName = 'Fajr';
    highlightedRowName = 'Fajr';
    isBetweenPrayers = false;
    windowStart = fajrMs;
    windowEnd = sunriseMs;
    startTimeStr = formatStartTime12Hour(cleanTime(today.fajr));
    endTimeStr = formatStartTime12Hour(cleanTime(today.sunrise));
    phase = 'FAJR';
    const raw = (nowMillis - fajrMs) / Math.max(1, sunriseMs - fajrMs);
    sunProgress = clamp01(raw) * 0.14;
  } else if (nowMillis < dhuhrMs) {
    currentName = 'Duha';
    highlightedRowName = null;
    isBetweenPrayers = true;
    windowStart = sunriseMs;
    windowEnd = dhuhrMs;
    startTimeStr = formatStartTime12Hour(cleanTime(today.sunrise));
    endTimeStr = formatStartTime12Hour(cleanTime(today.dhuhr));
    phase = 'DUHA';
    const raw = (nowMillis - sunriseMs) / Math.max(1, dhuhrMs - sunriseMs);
    sunProgress = 0.14 + clamp01(raw) * 0.3;
  } else if (nowMillis < asrMs) {
    currentName = 'Dhuhr';
    highlightedRowName = 'Dhuhr';
    isBetweenPrayers = false;
    windowStart = dhuhrMs;
    windowEnd = asrMs;
    startTimeStr = formatStartTime12Hour(cleanTime(today.dhuhr));
    endTimeStr = formatStartTime12Hour(cleanTime(today.asr));
    phase = 'DHUHR';
    const raw = (nowMillis - dhuhrMs) / Math.max(1, asrMs - dhuhrMs);
    sunProgress = 0.44 + clamp01(raw) * 0.2;
  } else if (nowMillis < maghribMs) {
    currentName = 'Asr';
    highlightedRowName = 'Asr';
    isBetweenPrayers = false;
    windowStart = asrMs;
    windowEnd = maghribMs;
    startTimeStr = formatStartTime12Hour(cleanTime(today.asr));
    endTimeStr = formatStartTime12Hour(cleanTime(today.maghrib));
    phase = 'ASR';
    const raw = (nowMillis - asrMs) / Math.max(1, maghribMs - asrMs);
    sunProgress = 0.64 + clamp01(raw) * 0.16;
  } else if (nowMillis < ishaMs) {
    currentName = 'Maghrib';
    highlightedRowName = 'Maghrib';
    isBetweenPrayers = false;
    windowStart = maghribMs;
    windowEnd = ishaMs;
    startTimeStr = formatStartTime12Hour(cleanTime(today.maghrib));
    endTimeStr = formatStartTime12Hour(cleanTime(today.isha));
    phase = 'MAGHRIB';
    const raw = (nowMillis - maghribMs) / Math.max(1, ishaMs - maghribMs);
    sunProgress = 0.8 + clamp01(raw) * 0.1;
  } else {
    currentName = 'Isha';
    highlightedRowName = 'Isha';
    isBetweenPrayers = false;
    windowStart = ishaMs;
    windowEnd = tomorrowFajrMs;
    startTimeStr = formatStartTime12Hour(cleanTime(today.isha));
    endTimeStr = tomorrow ? formatStartTime12Hour(cleanTime(tomorrow.fajr)) : formatStartTime12Hour(cleanTime(today.fajr));
    phase = 'ISHA';
    const raw = (nowMillis - ishaMs) / Math.max(1, tomorrowFajrMs - ishaMs);
    sunProgress = 0.9 + clamp01(raw) * 0.1;
  }

  const totalWindow = Math.max(1, windowEnd - windowStart);
  const elapsed = Math.min(totalWindow, Math.max(0, nowMillis - windowStart));
  const progressFraction = elapsed / totalWindow;
  const remainingMillis = Math.max(0, windowEnd - nowMillis);

  const markers: SunArcMarker[] = [
    {
      label: 'Fajr',
      position: 0.04,
      isPassed: nowMillis >= fajrMs,
      isCurrent: currentName === 'Fajr',
    },
    {
      label: 'Sunrise',
      position: 0.14,
      isPassed: nowMillis >= sunriseMs,
      isCurrent: currentName === 'Duha',
    },
    {
      label: 'Dhuhr',
      position: 0.44,
      isPassed: nowMillis >= dhuhrMs,
      isCurrent: currentName === 'Dhuhr',
    },
    {
      label: 'Asr',
      position: 0.64,
      isPassed: nowMillis >= asrMs,
      isCurrent: currentName === 'Asr',
    },
    {
      label: 'Maghrib',
      position: 0.8,
      isPassed: nowMillis >= maghribMs,
      isCurrent: currentName === 'Maghrib',
    },
    {
      label: 'Isha',
      position: 0.92,
      isPassed: nowMillis >= ishaMs || nowMillis < fajrMs,
      isCurrent: currentName === 'Isha',
    },
  ];

  return {
    currentPrayer: {
      name: currentName,
      highlightedRowName,
      isBetweenPrayers,
      startTimeStr,
      endTimeStr,
      formattedRemaining: formatDuration(remainingMillis),
      progressFraction,
    },
    sunArcState: {
      sunProgress: Math.min(0.97, Math.max(0.03, sunProgress)),
      phase,
      markers,
    },
  };
}
