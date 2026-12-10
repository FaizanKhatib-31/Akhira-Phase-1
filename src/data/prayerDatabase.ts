import * as SQLite from 'expo-sqlite';
import type { PrayerTimeRecord } from '../domain/prayerWindow';

const DB_NAME = 'namaz_times_database.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS prayer_times (
          dateStr TEXT PRIMARY KEY NOT NULL,
          dateReadable TEXT NOT NULL,
          dayOfWeek TEXT NOT NULL,
          hijriDateStr TEXT NOT NULL,
          fajr TEXT NOT NULL,
          sunrise TEXT NOT NULL,
          dhuhr TEXT NOT NULL,
          asr TEXT NOT NULL,
          maghrib TEXT NOT NULL,
          isha TEXT NOT NULL,
          timestamp INTEGER NOT NULL,
          city TEXT NOT NULL,
          country TEXT NOT NULL,
          methodId INTEGER NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

export async function getPrayerTimesForFilter(
  city: string,
  country: string,
  methodId: number,
): Promise<PrayerTimeRecord[]> {
  const db = await getDatabase();
  return db.getAllAsync<PrayerTimeRecord>(
    'SELECT * FROM prayer_times WHERE LOWER(city) = LOWER(?) AND LOWER(country) = LOWER(?) AND methodId = ? ORDER BY timestamp ASC',
    [city, country, methodId],
  );
}

export async function getPrayerTimeForDate(
  dateStr: string,
  city: string,
  country: string,
): Promise<PrayerTimeRecord | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<PrayerTimeRecord>(
    'SELECT * FROM prayer_times WHERE dateStr = ? AND LOWER(city) = LOWER(?) AND LOWER(country) = LOWER(?) LIMIT 1',
    [dateStr, city, country],
  );
  return row ?? null;
}

export async function insertPrayerTimes(records: readonly PrayerTimeRecord[]): Promise<void> {
  if (records.length === 0) return;
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const r of records) {
      await db.runAsync(
        `INSERT OR REPLACE INTO prayer_times (
          dateStr, dateReadable, dayOfWeek, hijriDateStr,
          fajr, sunrise, dhuhr, asr, maghrib, isha,
          timestamp, city, country, methodId
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          r.dateStr,
          r.dateReadable,
          r.dayOfWeek,
          r.hijriDateStr,
          r.fajr,
          r.sunrise,
          r.dhuhr,
          r.asr,
          r.maghrib,
          r.isha,
          r.timestamp,
          r.city,
          r.country,
          r.methodId,
        ],
      );
    }
  });
}

export async function clearAllPrayerTimes(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM prayer_times');
}
