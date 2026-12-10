import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SAHIH_HADITH_CATALOG,
  SahihHadithSelector,
  type HadithSelectionState,
  type SahihHadith,
} from '../domain/hadithCatalog';

const KEY_LAST_DATE = 'hadith_last_date';
const KEY_LAST_ID = 'hadith_last_id';
const KEY_SEEN_IDS = 'hadith_seen_ids';

async function persistSelection(todayDateKey: string, state: HadithSelectionState): Promise<void> {
  await AsyncStorage.multiSet([
    [KEY_LAST_DATE, todayDateKey],
    [KEY_LAST_ID, state.selectedHadith.id],
    [KEY_SEEN_IDS, JSON.stringify(state.updatedSeenIds)],
  ]);
}

function parseSeenIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export async function getDailyHadith(todayDateKey: string): Promise<SahihHadith> {
  try {
    const entries = await AsyncStorage.multiGet([KEY_LAST_DATE, KEY_LAST_ID, KEY_SEEN_IDS]);
    const map = new Map(entries);
    const lastDateKey = map.get(KEY_LAST_DATE) ?? null;
    const lastHadithId = map.get(KEY_LAST_ID) ?? null;
    const seenIds = parseSeenIds(map.get(KEY_SEEN_IDS) ?? null);

    const state = SahihHadithSelector.selectForDate({
      todayDateKey,
      lastDateKey,
      lastHadithId,
      seenIds,
    });
    await persistSelection(todayDateKey, state);
    return state.selectedHadith;
  } catch {
    return SAHIH_HADITH_CATALOG[0];
  }
}

export async function cycleToNextHadith(todayDateKey: string): Promise<SahihHadith> {
  try {
    const entries = await AsyncStorage.multiGet([KEY_LAST_ID, KEY_SEEN_IDS]);
    const map = new Map(entries);
    const currentHadithId = map.get(KEY_LAST_ID) ?? null;
    const seenIds = parseSeenIds(map.get(KEY_SEEN_IDS) ?? null);

    const state = SahihHadithSelector.selectNextUnseen({
      currentHadithId,
      seenIds,
    });
    await persistSelection(todayDateKey, state);
    return state.selectedHadith;
  } catch {
    return SAHIH_HADITH_CATALOG[0];
  }
}
