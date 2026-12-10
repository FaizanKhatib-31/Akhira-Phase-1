import AsyncStorage from '@react-native-async-storage/async-storage';

export type MasjidPreset = {
  readonly id: string;
  readonly name: string;
  readonly fajrJamaat: string;
  readonly dhuhrJamaat: string;
  readonly asrJamaat: string;
  readonly maghribJamaat: string;
  readonly ishaJamaat: string;
};

export function jamaatForPrayer(preset: MasjidPreset | null | undefined, prayerName: string): string {
  if (!preset) return '';
  switch (prayerName) {
    case 'Fajr':
      return preset.fajrJamaat.trim();
    case 'Dhuhr':
      return preset.dhuhrJamaat.trim();
    case 'Asr':
      return preset.asrJamaat.trim();
    case 'Maghrib':
      return preset.maghribJamaat.trim();
    case 'Isha':
      return preset.ishaJamaat.trim();
    default:
      return '';
  }
}

const KEY_PRESETS_JSON = 'masjid_presets_json';
const KEY_SELECTED_PRESET_ID = 'selected_masjid_preset_id';

export async function loadMasjidPresets(): Promise<MasjidPreset[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY_PRESETS_JSON);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as MasjidPreset[]) : [];
  } catch {
    return [];
  }
}

export async function saveMasjidPresets(presets: readonly MasjidPreset[]): Promise<void> {
  await AsyncStorage.setItem(KEY_PRESETS_JSON, JSON.stringify(presets));
}

export async function loadSelectedMasjidPresetId(): Promise<string | null> {
  const value = await AsyncStorage.getItem(KEY_SELECTED_PRESET_ID);
  return value && value.trim().length > 0 ? value : null;
}

export async function saveSelectedMasjidPresetId(presetId: string | null): Promise<void> {
  if (!presetId || presetId.trim().length === 0) {
    await AsyncStorage.removeItem(KEY_SELECTED_PRESET_ID);
  } else {
    await AsyncStorage.setItem(KEY_SELECTED_PRESET_ID, presetId);
  }
}
