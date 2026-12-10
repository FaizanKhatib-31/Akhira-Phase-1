import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppSettings = {
  readonly city: string;
  readonly country: string;
  readonly methodId: number;
  readonly leadMinutes: number;
  readonly notifyEnabled: boolean;
  readonly tasbihCount: number;
};

export const DEFAULT_SETTINGS: AppSettings = {
  city: 'Mumbai',
  country: 'India',
  methodId: 99,
  leadMinutes: 20,
  notifyEnabled: true,
  tasbihCount: 0,
};

const KEYS = {
  city: 'namaz_setting_city',
  country: 'namaz_setting_country',
  methodId: 'namaz_setting_method_id',
  leadMinutes: 'namaz_setting_lead_minutes',
  notifyEnabled: 'namaz_setting_notify_enabled',
  tasbihCount: 'namaz_setting_tasbih_count',
} as const;

export async function loadAppSettings(): Promise<AppSettings> {
  try {
    const entries = await AsyncStorage.multiGet([
      KEYS.city,
      KEYS.country,
      KEYS.methodId,
      KEYS.leadMinutes,
      KEYS.notifyEnabled,
      KEYS.tasbihCount,
    ]);
    const map = new Map(entries);
    const city = map.get(KEYS.city)?.trim() || DEFAULT_SETTINGS.city;
    const country = map.get(KEYS.country)?.trim() || DEFAULT_SETTINGS.country;
    const methodRaw = map.get(KEYS.methodId);
    const leadRaw = map.get(KEYS.leadMinutes);
    const notifyRaw = map.get(KEYS.notifyEnabled);
    const tasbihRaw = map.get(KEYS.tasbihCount);

    return {
      city,
      country,
      methodId: methodRaw !== null && methodRaw !== undefined ? Number.parseInt(methodRaw, 10) || DEFAULT_SETTINGS.methodId : DEFAULT_SETTINGS.methodId,
      leadMinutes: leadRaw !== null && leadRaw !== undefined ? Math.min(180, Math.max(0, Number.parseInt(leadRaw, 10) || 0)) : DEFAULT_SETTINGS.leadMinutes,
      notifyEnabled: notifyRaw === null || notifyRaw === undefined ? DEFAULT_SETTINGS.notifyEnabled : notifyRaw === 'true',
      tasbihCount: tasbihRaw !== null && tasbihRaw !== undefined ? Math.max(0, Number.parseInt(tasbihRaw, 10) || 0) : DEFAULT_SETTINGS.tasbihCount,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveLocationSettings(city: string, country: string): Promise<void> {
  await AsyncStorage.multiSet([
    [KEYS.city, city],
    [KEYS.country, country],
  ]);
}

export async function saveMethodIdSetting(methodId: number): Promise<void> {
  await AsyncStorage.setItem(KEYS.methodId, String(methodId));
}

export async function saveLeadMinutesSetting(leadMinutes: number): Promise<void> {
  await AsyncStorage.setItem(KEYS.leadMinutes, String(Math.min(180, Math.max(0, leadMinutes))));
}

export async function saveNotifyEnabledSetting(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.notifyEnabled, enabled ? 'true' : 'false');
}

export async function saveTasbihCountSetting(count: number): Promise<void> {
  await AsyncStorage.setItem(KEYS.tasbihCount, String(Math.max(0, count)));
}
