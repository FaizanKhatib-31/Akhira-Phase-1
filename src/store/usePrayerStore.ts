import { create } from 'zustand';
import { getDailyHadith, cycleToNextHadith } from '../data/hadithStorage';
import {
  loadMasjidPresets,
  loadSelectedMasjidPresetId,
  saveMasjidPresets,
  saveSelectedMasjidPresetId,
  type MasjidPreset,
} from '../data/masjidPresetRepository';
import {
  getPrayerTimeForDate,
  getPrayerTimesForFilter,
  insertPrayerTimes,
} from '../data/prayerDatabase';
import { fetchPrayerTimesFromRemote } from '../data/prayerTimesApi';
import {
  DEFAULT_SETTINGS,
  loadAppSettings,
  saveLeadMinutesSetting,
  saveLocationSettings,
  saveMethodIdSetting,
  saveNotifyEnabledSetting,
  saveTasbihCountSetting,
} from '../data/settingsRepository';
import { SAHIH_HADITH_CATALOG, type SahihHadith } from '../domain/hadithCatalog';
import {
  CALCULATION_METHODS,
  computeCurrentPrayerAndSunArc,
  formatDateIsoKey,
  formatDateStr,
  type CurrentPrayerInfo,
  type PrayerTimeRecord,
  type SunArcState,
} from '../domain/prayerWindow';
import {
  calculateDistanceKm,
  calculateQiblaBearing,
  resolveCityCoordinates,
} from '../domain/qiblaCalculator';
import type { PrayerAlarmPort } from '../services/prayer-alarm/prayer-alarm-port';

export type PrayerUiState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error'; readonly message: string }
  | {
      readonly kind: 'success';
      readonly todayPrayers: PrayerTimeRecord | null;
      readonly tomorrowPrayers: PrayerTimeRecord | null;
    };

export type QiblaLocationState = {
  readonly latitude: number;
  readonly longitude: number;
  readonly isUsingGps: boolean;
  readonly locationLabel: string;
  readonly qiblaBearing: number;
  readonly distanceKm: number;
};

function buildQiblaLocationState(
  latitude: number,
  longitude: number,
  isUsingGps: boolean,
  label: string,
): QiblaLocationState {
  return {
    latitude,
    longitude,
    isUsingGps,
    locationLabel: label,
    qiblaBearing: calculateQiblaBearing(latitude, longitude),
    distanceKm: calculateDistanceKm(latitude, longitude),
  };
}

const DEFAULT_FALLBACK_COORDS = resolveCityCoordinates(DEFAULT_SETTINGS.city);

type PrayerStore = {
  readonly initialized: boolean;
  readonly city: string;
  readonly country: string;
  readonly methodId: number;
  readonly leadMinutes: number;
  readonly notifyEnabled: boolean;
  readonly tasbihCount: number;
  readonly uiState: PrayerUiState;
  readonly currentPrayer: CurrentPrayerInfo | null;
  readonly highlightedRowName: string | null;
  readonly sunArcState: SunArcState;
  readonly dailyHadith: SahihHadith;
  readonly masjidPresets: readonly MasjidPreset[];
  readonly selectedMasjidPresetId: string | null;
  readonly qiblaLocation: QiblaLocationState;
  readonly toastMessage: string | null;

  readonly yesterdayCache: PrayerTimeRecord | null;
  readonly todayCache: PrayerTimeRecord | null;
  readonly tomorrowCache: PrayerTimeRecord | null;

  initialize: (prayerAlarm: PrayerAlarmPort) => Promise<void>;
  refreshFromCacheOrRemote: (prayerAlarm: PrayerAlarmPort) => Promise<void>;
  fetchPrayerTimesFromNetwork: (prayerAlarm: PrayerAlarmPort) => Promise<void>;
  tickCountdown: (now?: Date) => void;
  updateCityAndCountry: (city: string, country: string, prayerAlarm: PrayerAlarmPort) => Promise<void>;
  updateMethod: (methodId: number, prayerAlarm: PrayerAlarmPort) => Promise<void>;
  updateLeadMinutes: (minutes: number, prayerAlarm: PrayerAlarmPort) => Promise<void>;
  toggleNotifyEnabled: (enabled: boolean, prayerAlarm: PrayerAlarmPort) => Promise<void>;
  incrementTasbih: () => void;
  decrementTasbih: () => void;
  resetTasbih: () => void;
  cycleHadith: () => Promise<void>;
  selectMasjidPreset: (presetId: string | null) => Promise<void>;
  saveMasjidPreset: (preset: MasjidPreset) => Promise<void>;
  deleteMasjidPreset: (presetId: string) => Promise<void>;
  updateGpsCoordinates: (latitude: number, longitude: number) => void;
  clearToast: () => void;
};

export const usePrayerStore = create<PrayerStore>((set, get) => ({
  initialized: false,
  city: DEFAULT_SETTINGS.city,
  country: DEFAULT_SETTINGS.country,
  methodId: DEFAULT_SETTINGS.methodId,
  leadMinutes: DEFAULT_SETTINGS.leadMinutes,
  notifyEnabled: DEFAULT_SETTINGS.notifyEnabled,
  tasbihCount: DEFAULT_SETTINGS.tasbihCount,
  uiState: { kind: 'loading' },
  currentPrayer: null,
  highlightedRowName: null,
  sunArcState: { sunProgress: 0.5, phase: 'DHUHR', markers: [] },
  dailyHadith: SAHIH_HADITH_CATALOG[0],
  masjidPresets: [],
  selectedMasjidPresetId: null,
  qiblaLocation: buildQiblaLocationState(
    DEFAULT_FALLBACK_COORDS[0],
    DEFAULT_FALLBACK_COORDS[1],
    false,
    DEFAULT_SETTINGS.city,
  ),
  toastMessage: null,

  yesterdayCache: null,
  todayCache: null,
  tomorrowCache: null,

  clearToast: () => set({ toastMessage: null }),

  tickCountdown: (now = new Date()) => {
    const { todayCache, yesterdayCache, tomorrowCache } = get();
    if (!todayCache) return;
    const { currentPrayer, sunArcState } = computeCurrentPrayerAndSunArc(
      todayCache,
      yesterdayCache,
      tomorrowCache,
      now,
    );
    const prevHighlight = get().highlightedRowName;
    if (prevHighlight !== currentPrayer.highlightedRowName) {
      set({
        currentPrayer,
        sunArcState,
        highlightedRowName: currentPrayer.highlightedRowName,
      });
    } else {
      set({ currentPrayer, sunArcState });
    }
  },

  initialize: async (prayerAlarm) => {
    if (get().initialized) return;
    const [settings, presets, selectedPresetId, dailyHadith] = await Promise.all([
      loadAppSettings(),
      loadMasjidPresets(),
      loadSelectedMasjidPresetId(),
      getDailyHadith(formatDateIsoKey(new Date())),
    ]);

    const fallbackCoords = resolveCityCoordinates(settings.city);
    set({
      initialized: true,
      city: settings.city,
      country: settings.country,
      methodId: settings.methodId,
      leadMinutes: settings.leadMinutes,
      notifyEnabled: settings.notifyEnabled,
      tasbihCount: settings.tasbihCount,
      masjidPresets: presets,
      selectedMasjidPresetId: selectedPresetId,
      dailyHadith,
      qiblaLocation: buildQiblaLocationState(
        fallbackCoords[0],
        fallbackCoords[1],
        false,
        settings.city,
      ),
    });

    await prayerAlarm.syncPreferences({
      notifyEnabled: settings.notifyEnabled,
      leadMinutes: settings.leadMinutes,
      city: settings.city,
      country: settings.country,
    });

    await get().refreshFromCacheOrRemote(prayerAlarm);
  },

  refreshFromCacheOrRemote: async (prayerAlarm) => {
    const { city, country, methodId } = get();
    const now = new Date();
    const todayStr = formatDateStr(now);
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const yesterdayStr = formatDateStr(yesterday);
    const tomorrowStr = formatDateStr(tomorrow);

    const records = await getPrayerTimesForFilter(city, country, methodId);
    const byDate = new Map(records.map((r) => [r.dateStr, r]));
    const todayEntity = byDate.get(todayStr) ?? null;

    if (todayEntity) {
      const yesterdayEntity =
        byDate.get(yesterdayStr) ?? (await getPrayerTimeForDate(yesterdayStr, city, country));
      const tomorrowEntity =
        byDate.get(tomorrowStr) ?? (await getPrayerTimeForDate(tomorrowStr, city, country));

      const { currentPrayer, sunArcState } = computeCurrentPrayerAndSunArc(
        todayEntity,
        yesterdayEntity,
        tomorrowEntity,
        now,
      );

      set({
        yesterdayCache: yesterdayEntity,
        todayCache: todayEntity,
        tomorrowCache: tomorrowEntity,
        currentPrayer,
        highlightedRowName: currentPrayer.highlightedRowName,
        sunArcState,
        uiState: {
          kind: 'success',
          todayPrayers: todayEntity,
          tomorrowPrayers: tomorrowEntity,
        },
      });

      await syncAlarmsIfEnabled(get(), prayerAlarm);
    } else {
      await get().fetchPrayerTimesFromNetwork(prayerAlarm);
    }
  },

  fetchPrayerTimesFromNetwork: async (prayerAlarm) => {
    const { city, country, methodId, todayCache } = get();
    if (!todayCache) {
      set({ uiState: { kind: 'loading' } });
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    const currentMonthResult = await fetchPrayerTimesFromRemote({
      year,
      month,
      city,
      country,
      methodId,
    });

    if (currentMonthResult.ok) {
      await insertPrayerTimes(currentMonthResult.value.records);

      if (currentMonthResult.value.resolvedCoords && !get().qiblaLocation.isUsingGps) {
        const [lat, lon] = currentMonthResult.value.resolvedCoords;
        set({
          qiblaLocation: buildQiblaLocationState(lat, lon, false, city),
        });
      }

      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      if (tomorrow.getMonth() !== now.getMonth()) {
        const nextMonthResult = await fetchPrayerTimesFromRemote({
          year: tomorrow.getFullYear(),
          month: tomorrow.getMonth() + 1,
          city,
          country,
          methodId,
        });
        if (nextMonthResult.ok) {
          await insertPrayerTimes(nextMonthResult.value.records);
        }
      }

      const todayStr = formatDateStr(now);
      const yesterdayStr = formatDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
      const tomorrowStr = formatDateStr(tomorrow);
      const cached = await getPrayerTimesForFilter(city, country, methodId);
      const byDate = new Map(cached.map((r) => [r.dateStr, r]));
      const todayEntity = byDate.get(todayStr) ?? currentMonthResult.value.records[0] ?? null;
      const yesterdayEntity = byDate.get(yesterdayStr) ?? null;
      const tomorrowEntity = byDate.get(tomorrowStr) ?? null;

      if (todayEntity) {
        const { currentPrayer, sunArcState } = computeCurrentPrayerAndSunArc(
          todayEntity,
          yesterdayEntity,
          tomorrowEntity,
          now,
        );
        set({
          yesterdayCache: yesterdayEntity,
          todayCache: todayEntity,
          tomorrowCache: tomorrowEntity,
          currentPrayer,
          highlightedRowName: currentPrayer.highlightedRowName,
          sunArcState,
          uiState: {
            kind: 'success',
            todayPrayers: todayEntity,
            tomorrowPrayers: tomorrowEntity,
          },
          toastMessage: `Prayer timings updated for ${city}`,
        });
        await syncAlarmsIfEnabled(get(), prayerAlarm);
      } else {
        set({
          uiState: {
            kind: 'error',
            message: 'No prayer data received for today.',
          },
        });
      }
    } else {
      if (!get().todayCache) {
        set({
          uiState: {
            kind: 'error',
            message: 'Unable to fetch prayer times. Check your internet connection or city spelling.',
          },
        });
      } else {
        set({
          toastMessage: `Offline: showing cached timings (${currentMonthResult.error})`,
        });
      }
    }
  },

  updateCityAndCountry: async (rawCity, rawCountry, prayerAlarm) => {
    const cleanCity = rawCity.trim();
    const cleanCountry = rawCountry.trim();
    if (!cleanCity || !cleanCountry) {
      set({ toastMessage: 'City and Country cannot be empty' });
      return;
    }

    await saveLocationSettings(cleanCity, cleanCountry);
    const currentQibla = get().qiblaLocation;
    const fallback = resolveCityCoordinates(cleanCity);

    set({
      city: cleanCity,
      country: cleanCountry,
      todayCache: null,
      tomorrowCache: null,
      yesterdayCache: null,
      qiblaLocation: currentQibla.isUsingGps
        ? currentQibla
        : buildQiblaLocationState(fallback[0], fallback[1], false, cleanCity),
    });

    await prayerAlarm.syncPreferences({
      notifyEnabled: get().notifyEnabled,
      leadMinutes: get().leadMinutes,
      city: cleanCity,
      country: cleanCountry,
    });

    await get().fetchPrayerTimesFromNetwork(prayerAlarm);
  },

  updateMethod: async (newMethodId, prayerAlarm) => {
    if (get().methodId === newMethodId) return;
    await saveMethodIdSetting(newMethodId);
    set({
      methodId: newMethodId,
      todayCache: null,
      tomorrowCache: null,
      yesterdayCache: null,
    });
    const methodName =
      CALCULATION_METHODS.find((m) => m.id === newMethodId)?.name ?? 'Calculation Method';
    set({ toastMessage: `Switched to ${methodName}` });
    await get().fetchPrayerTimesFromNetwork(prayerAlarm);
  },

  updateLeadMinutes: async (minutes, prayerAlarm) => {
    const clamped = Math.min(180, Math.max(0, Math.round(minutes)));
    set({ leadMinutes: clamped });
    await saveLeadMinutesSetting(clamped);
    await prayerAlarm.syncPreferences({
      notifyEnabled: get().notifyEnabled,
      leadMinutes: clamped,
      city: get().city,
      country: get().country,
    });
    await syncAlarmsIfEnabled(get(), prayerAlarm);
  },

  toggleNotifyEnabled: async (enabled, prayerAlarm) => {
    set({ notifyEnabled: enabled });
    await saveNotifyEnabledSetting(enabled);
    await prayerAlarm.syncPreferences({
      notifyEnabled: enabled,
      leadMinutes: get().leadMinutes,
      city: get().city,
      country: get().country,
    });
    if (enabled) {
      await syncAlarmsIfEnabled(get(), prayerAlarm);
      set({ toastMessage: `Prayer reminders enabled (${get().leadMinutes}m prior)` });
    } else {
      await prayerAlarm.cancelAllAlarms();
      set({ toastMessage: 'Prayer reminders disabled' });
    }
  },

  incrementTasbih: () => {
    const next = get().tasbihCount + 1;
    set({ tasbihCount: next });
    void saveTasbihCountSetting(next);
  },

  decrementTasbih: () => {
    const next = Math.max(0, get().tasbihCount - 1);
    set({ tasbihCount: next });
    void saveTasbihCountSetting(next);
  },

  resetTasbih: () => {
    set({ tasbihCount: 0 });
    void saveTasbihCountSetting(0);
  },

  cycleHadith: async () => {
    const next = await cycleToNextHadith(formatDateIsoKey(new Date()));
    set({ dailyHadith: next });
  },

  selectMasjidPreset: async (presetId) => {
    set({ selectedMasjidPresetId: presetId });
    await saveSelectedMasjidPresetId(presetId);
  },

  saveMasjidPreset: async (preset) => {
    const existing = get().masjidPresets;
    const idx = existing.findIndex((p) => p.id === preset.id);
    const updated =
      idx >= 0
        ? existing.map((p, i) => (i === idx ? preset : p))
        : [...existing, preset];
    set({
      masjidPresets: updated,
      selectedMasjidPresetId: preset.id,
      toastMessage: `Saved ${preset.name}`,
    });
    await Promise.all([
      saveMasjidPresets(updated),
      saveSelectedMasjidPresetId(preset.id),
    ]);
  },

  deleteMasjidPreset: async (presetId) => {
    const updated = get().masjidPresets.filter((p) => p.id !== presetId);
    const nextSelected =
      get().selectedMasjidPresetId === presetId ? null : get().selectedMasjidPresetId;
    set({
      masjidPresets: updated,
      selectedMasjidPresetId: nextSelected,
      toastMessage: 'Masjid preset removed',
    });
    await Promise.all([
      saveMasjidPresets(updated),
      saveSelectedMasjidPresetId(nextSelected),
    ]);
  },

  updateGpsCoordinates: (latitude, longitude) => {
    set({
      qiblaLocation: buildQiblaLocationState(latitude, longitude, true, 'Live GPS'),
    });
  },
}));

async function syncAlarmsIfEnabled(
  state: Pick<
    PrayerStore,
    'notifyEnabled' | 'todayCache' | 'tomorrowCache' | 'leadMinutes' | 'city' | 'country'
  >,
  prayerAlarm: PrayerAlarmPort,
): Promise<void> {
  if (!state.notifyEnabled || !state.todayCache) {
    return;
  }
  await prayerAlarm.scheduleAlarms({
    today: state.todayCache,
    tomorrow: state.tomorrowCache,
    leadMinutes: state.leadMinutes,
    notifyEnabled: state.notifyEnabled,
    city: state.city,
    country: state.country,
  });
}
