import { err, ok, type Result } from '../core/result';
import type { PrayerTimeRecord } from '../domain/prayerWindow';
import { parseIslamicFinderHtml } from './islamicFinderParser';

type AladhanCalendarResponse = {
  code: number;
  status: string;
  data: Array<{
    timings: {
      Fajr: string;
      Sunrise: string;
      Dhuhr: string;
      Asr: string;
      Maghrib: string;
      Isha: string;
    };
    date: {
      readable: string;
      timestamp: string;
      gregorian: {
        date: string;
        weekday: { en: string };
      };
      hijri: {
        day: string;
        month: { en: string };
        year: string;
      };
    };
    meta: {
      latitude: number;
      longitude: number;
    };
  }>;
};

export type FetchPrayerTimesSuccess = {
  readonly records: PrayerTimeRecord[];
  readonly resolvedCoords: readonly [number, number] | null;
};

const ALADHAN_BASE_URL = 'https://api.aladhan.com/v1/';
const ISLAMIC_FINDER_MUMBAI_URL =
  'https://www.islamicfinder.org/world/india/1275339/mumbai-prayer-times/';

async function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 15000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPrayerTimesFromRemote(params: {
  year: number;
  month: number;
  city: string;
  country: string;
  methodId: number;
}): Promise<Result<FetchPrayerTimesSuccess, string>> {
  const { year, month, city, country, methodId } = params;

  if (methodId === 99) {
    try {
      const response = await fetchWithTimeout(ISLAMIC_FINDER_MUMBAI_URL, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });
      if (!response.ok) {
        return err(`Islamic Finder returned HTTP ${response.status}`);
      }
      const html = await response.text();
      if (!html) {
        return err('Failed to fetch web page from Islamic Finder India');
      }
      const records = parseIslamicFinderHtml(html, year, month, city, country);
      if (records.length === 0) {
        return err('Could not parse prayer times from Islamic Finder');
      }
      return ok({
        records,
        resolvedCoords: [19.076, 72.8777],
      });
    } catch (e) {
      return err(e instanceof Error ? e.message : 'Failed to fetch from Islamic Finder');
    }
  }

  try {
    const query = new URLSearchParams({
      city,
      country,
      method: String(methodId),
    });
    const url = `${ALADHAN_BASE_URL}calendarByCity/${year}/${month}?${query.toString()}`;
    const response = await fetchWithTimeout(url);
    if (!response.ok) {
      return err(`Aladhan API returned HTTP ${response.status}`);
    }
    const payload = (await response.json()) as AladhanCalendarResponse;
    if (payload.code !== 200 || !Array.isArray(payload.data)) {
      return err(`API returned code ${payload.code}: ${payload.status}`);
    }

    const firstMeta = payload.data[0]?.meta;
    const resolvedCoords: readonly [number, number] | null = firstMeta
      ? [firstMeta.latitude, firstMeta.longitude]
      : null;

    const nowSec = Math.floor(Date.now() / 1000);
    const records: PrayerTimeRecord[] = payload.data.map((dayData) => ({
      dateStr: dayData.date.gregorian.date,
      dateReadable: dayData.date.readable,
      dayOfWeek: dayData.date.gregorian.weekday.en,
      hijriDateStr: `${dayData.date.hijri.day} ${dayData.date.hijri.month.en} ${dayData.date.hijri.year}`,
      fajr: dayData.timings.Fajr,
      sunrise: dayData.timings.Sunrise,
      dhuhr: dayData.timings.Dhuhr,
      asr: dayData.timings.Asr,
      maghrib: dayData.timings.Maghrib,
      isha: dayData.timings.Isha,
      timestamp: Number.parseInt(dayData.date.timestamp, 10) || nowSec,
      city,
      country,
      methodId,
    }));

    if (records.length === 0) {
      return err('No prayer data received in Aladhan API response');
    }

    return ok({ records, resolvedCoords });
  } catch (e) {
    return err(e instanceof Error ? e.message : 'Network error fetching prayer times');
  }
}
